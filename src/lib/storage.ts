import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Where the Supabase session lives.
 *
 * Native uses the keychain/keystore through SecureStore. SecureStore has a
 * ~2048 byte limit on Android, so values are chunked: one metadata key holding
 * the chunk count, then `key_0…key_n`. Web has no SecureStore at all — its web
 * build is an empty module — so the browser keeps the same keys in
 * `localStorage`, which is the only durable storage a page has.
 *
 * Everything Supabase persists (session, PKCE verifier) goes through this, so
 * one account can never read the other's leftovers.
 */
const CHUNK_SIZE = 1800;
const KEY_PREFIX = 'dd_sb_';

const secureStorage = {
  async getItem(key: string) {
    const meta = await SecureStore.getItemAsync(KEY_PREFIX + key);
    if (!meta) return null;
    const count = parseInt(meta, 10);
    let out = '';
    for (let i = 0; i < count; i++) {
      const c = await SecureStore.getItemAsync(`${KEY_PREFIX}${key}_${i}`);
      if (c == null) return null;
      out += c;
    }
    return out;
  },
  async setItem(key: string, value: string) {
    const count = Math.ceil(value.length / CHUNK_SIZE) || 1;
    await SecureStore.setItemAsync(KEY_PREFIX + key, String(count));
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(
        `${KEY_PREFIX}${key}_${i}`,
        value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
      );
    }
  },
  async removeItem(key: string) {
    const meta = await SecureStore.getItemAsync(KEY_PREFIX + key);
    if (meta) {
      const count = parseInt(meta, 10);
      for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${KEY_PREFIX}${key}_${i}`);
    }
    await SecureStore.deleteItemAsync(KEY_PREFIX + key);
  },
};

/**
 * localStorage can throw: Safari in private mode, and any browser with cookies
 * blocked. A storage failure must degrade to "not signed in", never to a crash
 * on the sign-in screen.
 */
const webStorage = {
  async getItem(key: string) {
    try {
      return window.localStorage.getItem(KEY_PREFIX + key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(KEY_PREFIX + key, value);
    } catch {
      // Quota or blocked storage — the session simply won't survive a reload.
    }
  },
  async removeItem(key: string) {
    try {
      window.localStorage.removeItem(KEY_PREFIX + key);
    } catch {
      // Nothing to clean up if storage is unavailable.
    }
  },
};

export const sessionStorage = Platform.OS === 'web' ? webStorage : secureStorage;
