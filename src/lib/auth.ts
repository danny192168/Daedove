import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { setCachedUserId } from './session';

// Expo Go does not register our custom scheme, so a `daedove://` redirect can
// never hand control back to the app.
//
// We cannot trust the usual signals on Android Expo Go 58.0.5: it reports
// `executionEnvironment: 'bare'`, `appOwnership: null` and an undefined
// `linkingUri`. The manifest's `extra.expoGo` section is the one thing that is
// only present in Expo Go, and `expoConfig.hostUri` carries the dev server
// address, so the two together identify the environment reliably.
//
// We also use `expo-linking` rather than `expo-auth-session`'s `makeRedirectUri`
// because `expo-auth-session` imports `expo-crypto` eagerly, which crashes the
// whole route tree when Expo Go's native module registry is degraded
// (see expo/expo#54020).
//
// Note that Supabase rejects redirect URLs whose host is a bare IP address, so
// Expo Go over LAN (`exp://192.168.x.x:8081`) can never work. Use
// `--localhost` with `adb reverse`, or `--tunnel`, which produce a hostname.
function resolveRedirectUri() {
  // A browser has no custom scheme to return to, and no popup to inherit: the
  // whole page navigates to Google and comes back to this same origin. The
  // route is a real URL, so Supabase only needs it in the redirect allow-list.
  if (Platform.OS === 'web') {
    // Static rendering has no `window`; the app is a client-only SPA today, but
    // an empty origin is a safer answer than a crash at import time.
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    return `${origin}/auth-callback`;
  }

  const isExpoGo = Constants.expoGoConfig != null;
  const hostUri = Constants.expoConfig?.hostUri;
  if (isExpoGo && hostUri) {
    return `exp://${hostUri}/--/auth-callback`;
  }
  return Linking.createURL('auth-callback', { scheme: 'daedove' });
}

export const redirectUri = resolveRedirectUri();

/**
 * Turns the OAuth redirect back into a session.
 *
 * Idempotent on purpose: in Expo Go the redirect arrives twice, once as the
 * return value of `openAuthSessionAsync` and once as an OS deep link handled by
 * `src/app/auth-callback.tsx`. Whichever runs second must not fail on an
 * already-redeemed authorization code.
 */
export async function completeAuthRedirect(url: string) {
  const parsed = new URL(url);

  const errParam =
    parsed.searchParams.get('error_description') ?? parsed.searchParams.get('error');
  if (errParam) throw new Error(errParam);

  const { data: existing } = await supabase.auth.getSession();
  if (existing.session) return;

  const code = parsed.searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // The other delivery path may have redeemed the code a moment ago.
      const { data: after } = await supabase.auth.getSession();
      if (!after.session) throw error;
    }
    return;
  }

  const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const accessToken = hash.get('access_token');
  const refreshToken = hash.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    return;
  }

  throw new Error('auth.noAuthCode');
}

export async function signInWithGoogle() {
  // A browser can navigate the whole page and come back signed in: the SDK
  // reads the code off the URL (`detectSessionInUrl`) and stores the session in
  // localStorage. A popup that has to hand a code back to the opener is the
  // mobile shape, and browsers block it often enough not to be worth it.
  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUri },
    });
    if (error) throw error;
    return;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirectUri, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data?.url) throw new Error('auth.noAuthUrl');

  const result = (await WebBrowser.openAuthSessionAsync(data.url, redirectUri)) as {
    type: string;
    url?: string;
  };

  if (result.type === 'dismiss' || result.type === 'cancel') {
    throw new Error('auth.signInClosed');
  }
  if (result.type !== 'success' || !result.url) {
    throw new Error('auth.signInFailed');
  }

  await completeAuthRedirect(result.url);
}

export async function signOut() {
  setCachedUserId(null);
  // Remove this device's push token while the session is still valid, so a
  // signed-out phone does not keep buzzing for the old account.
  try {
    const { unregisterPushToken } = await import('./notifications');
    await unregisterPushToken();
  } catch {
    // Best effort.
  }
  await supabase.auth.signOut();
}
