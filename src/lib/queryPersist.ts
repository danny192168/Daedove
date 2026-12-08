import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient } from '@tanstack/react-query';

/**
 * A tiny cache-on-disk layer for React Query.
 *
 * React Query already keeps data in memory, so revisiting a chat within a
 * session is instant. This adds the same benefit across cold starts: the last
 * known conversations and messages render immediately from AsyncStorage while a
 * background refetch quietly replaces them.
 *
 * Hydrated data is written with `updatedAt: 0` so it is treated as stale — the
 * screen shows the saved copy instantly and still refreshes from the network.
 */
const PREFIX = 'daedove:query:';

function storageKey(key: readonly unknown[]) {
  return PREFIX + JSON.stringify(key);
}

export function persistQuery<T>(key: readonly unknown[], data: T | undefined) {
  if (data === undefined) return;
  AsyncStorage.setItem(storageKey(key), JSON.stringify(data)).catch(() => {});
}

export async function hydrateQuery<T>(queryClient: QueryClient, key: readonly unknown[]) {
  // Never clobber fresher in-memory data.
  if (queryClient.getQueryData(key) !== undefined) return;
  try {
    const raw = await AsyncStorage.getItem(storageKey(key));
    if (!raw) return;
    const data = JSON.parse(raw) as T;
    queryClient.setQueryData<T>(key, data, { updatedAt: 0 });
  } catch {
    // A corrupt entry should never block the screen.
  }
}
