import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as Updates from 'expo-updates';

export type UpdateNotice =
  | { kind: 'web'; version: string }
  | { kind: 'ota'; version: string }
  | { kind: 'native'; version: string; url: string };

export type ReleaseManifest = {
  version: string;
  build?: number;
  apk?: string;
  page?: string;
  store?: { android?: string; ios?: string };
};

const DISMISS_KEY = 'daedove.update.dismissed';
const RELEASE_URL =
  process.env.EXPO_PUBLIC_RELEASE_URL ?? 'https://daedove.citcs.site/release.json';
const WEB_CHECK_INTERVAL = 5 * 60 * 1000;
const NATIVE_CHECK_INTERVAL = 6 * 60 * 60 * 1000;

/** Remember the last dismissed notice, one version per platform-kind. */
function noticeKey(notice: UpdateNotice): string {
  return `${notice.kind}:${notice.version}`;
}

function parseDismissed(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === 'string');
  } catch {
    // Old format was a single key string.
  }
  return [raw];
}

export async function isNoticeDismissed(notice: UpdateNotice): Promise<boolean> {
  const raw = await AsyncStorage.getItem(DISMISS_KEY).catch(() => null);
  return parseDismissed(raw).includes(noticeKey(notice));
}

export async function dismissNotice(notice: UpdateNotice): Promise<void> {
  const raw = await AsyncStorage.getItem(DISMISS_KEY).catch(() => null);
  const next = Array.from(new Set([...parseDismissed(raw), noticeKey(notice)])).slice(-12);
  await AsyncStorage.setItem(DISMISS_KEY, JSON.stringify(next)).catch(() => {});
}

function parseVersion(value: string | null | undefined): number[] {
  return String(value ?? '')
    .split(/[.-]/)
    .map((part) => parseInt(part, 10))
    .map((n) => (Number.isFinite(n) ? n : 0));
}

/** True when `remote` is a strictly newer version/build than `current`. */
export function isNewerRelease(
  remoteVersion: string,
  remoteBuild: number | null | undefined,
  currentVersion: string | null | undefined,
  currentBuild: string | number | null | undefined
): boolean {
  const a = parseVersion(remoteVersion);
  const b = parseVersion(currentVersion);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  const rb = Number(remoteBuild);
  const cb = Number(currentBuild);
  return Number.isFinite(rb) && Number.isFinite(cb) && rb > cb;
}

/** Stable fingerprint of the hashed Expo web bundles referenced by a page. */
function hashStaticUrls(urls: string[]): string {
  const joined = Array.from(new Set(urls)).sort().join('|');
  if (!joined) return '';
  let hash = 5381;
  for (let i = 0; i < joined.length; i++) hash = ((hash << 5) + hash + joined.charCodeAt(i)) | 0;
  return `${(hash >>> 0).toString(36)}`;
}

function webFingerprint(html: string): string {
  const matches = html.match(/\/_expo\/static\/[^"'\s<>)]+/g) ?? [];
  return hashStaticUrls(matches);
}

/**
 * Watch the deployment for a new web bundle. The page keeps running while a
 * banner offers a reload; nothing reloads on its own and could lose a draft.
 */
export function watchWebUpdate(onUpdate: (notice: UpdateNotice) => void): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  // Baseline comes from the server's index page rather than the live DOM:
  // Expo's async routes inject extra chunk <script> tags at runtime, which
  // would otherwise look like a new deploy on every route change.
  let baseline: string | null = null;
  let stopped = false;
  let checking = false;

  async function check() {
    if (checking || stopped) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    checking = true;
    try {
      const res = await fetch(`/?_=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const next = webFingerprint(await res.text());
      if (!next) return;
      if (baseline === null) {
        baseline = next;
        return;
      }
      if (!stopped && next !== baseline) {
        onUpdate({ kind: 'web', version: next });
      }
    } catch {
      // Offline or mid-deploy: the next tick will try again.
    } finally {
      checking = false;
    }
  }

  void check();
  const timer = window.setInterval(() => void check(), WEB_CHECK_INTERVAL);
  const onVisibility = () => {
    if (document.visibilityState === 'visible') void check();
  };
  const onOnline = () => void check();
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onOnline);

  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
  };
}

export function reloadWebForUpdate(): void {
  if (typeof window !== 'undefined') window.location.reload();
}

async function checkOtaUpdate(): Promise<UpdateNotice | null> {
  if (Platform.OS === 'web' || !Updates.isEnabled) return null;
  try {
    const result = await Updates.checkForUpdateAsync();
    if (result.isAvailable) {
      const manifest = result.manifest as { id?: string } | undefined;
      return { kind: 'ota', version: manifest?.id ?? 'next' };
    }
  } catch {
    // Dev clients, Expo Go and offline launches are all expected failures.
  }
  return null;
}

async function applyOtaUpdate(): Promise<void> {
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

export async function checkNativeRelease(): Promise<UpdateNotice | null> {
  if (Platform.OS === 'web') return null;
  if (Constants.executionEnvironment === 'storeClient') return null;
  const currentVersion =
    Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? null;
  const currentBuild =
    Application.nativeBuildVersion ??
    (Platform.OS === 'android' ? Constants.expoConfig?.android?.versionCode : undefined) ??
    null;
  try {
    const res = await fetch(`${RELEASE_URL}?_=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const manifest = (await res.json()) as ReleaseManifest;
    if (!manifest?.version) return null;
    if (!isNewerRelease(manifest.version, manifest.build, currentVersion, currentBuild)) return null;
    const storeUrl = Platform.OS === 'ios' ? manifest.store?.ios : manifest.store?.android;
    const url = storeUrl ?? manifest.apk ?? manifest.page;
    if (!url) return null;
    return { kind: 'native', version: `${manifest.version}${manifest.build ? ` (${manifest.build})` : ''}`, url };
  } catch {
    return null;
  }
}

export type UpdateHandlers = {
  onNotice: (notice: UpdateNotice) => void;
  /** Resolves a dismissed notice from storage before showing anything. */
  isDismissed: (notice: UpdateNotice) => Promise<boolean>;
};

/**
 * Watch for web, EAS OTA and native-build updates. OTA and native checks run
 * at launch and whenever the app returns to the foreground.
 */
export function watchAppUpdates(handlers: UpdateHandlers): () => void {
  let stopped = false;

  async function present(notice: UpdateNotice | null) {
    if (!notice || stopped) return;
    if (await handlers.isDismissed(notice)) return;
    if (!stopped) handlers.onNotice(notice);
  }

  if (Platform.OS === 'web') {
    return watchWebUpdate((notice) => {
      void present(notice);
    });
  }

  let lastOta = 0;
  let lastNative = 0;
  async function check(force = false) {
    if (stopped) return;
    const now = Date.now();
    if (force || now - lastOta > NATIVE_CHECK_INTERVAL) {
      lastOta = now;
      void present(await checkOtaUpdate());
    }
    if (force || now - lastNative > NATIVE_CHECK_INTERVAL) {
      lastNative = now;
      void present(await checkNativeRelease());
    }
  }

  void check(true);
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void check(false);
  });
  return () => {
    stopped = true;
    sub.remove();
  };
}

export async function runUpdateAction(
  notice: UpdateNotice,
  openUrl: (url: string) => Promise<unknown>
): Promise<void> {
  if (notice.kind === 'web') {
    reloadWebForUpdate();
    return;
  }
  if (notice.kind === 'ota') {
    await applyOtaUpdate();
    return;
  }
  await openUrl(notice.url);
}
