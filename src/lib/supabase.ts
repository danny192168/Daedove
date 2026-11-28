import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { env } from './env';

// SecureStore has a ~2048 byte limit on Android, so chunk large values.
const CHUNK_SIZE = 1800;
const KEY_PREFIX = 'dd_sb_';

const storage = {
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

export const supabase = createClient(env.supabaseUrl, env.supabaseKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});