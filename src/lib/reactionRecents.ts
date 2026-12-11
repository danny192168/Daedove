import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The four emojis offered first when reacting.
 *
 * Messenger-style: the sheet shows your recently used reactions (or the
 * defaults before you have any) instead of a wall of ten, and a single "more"
 * control opens the full set. Keeping the recents on disk means the row stays
 * personal across cold starts without a round trip to the database.
 */
const KEY = 'daedove:reaction-recents:v1';
const MAX = 6;

/** Emojis shown when the user has not reacted to anything yet. */
export const DEFAULT_REACTIONS = ['❤️', '👍', '😂', '😮'];

let cache: string[] | null = null;

export async function loadRecentReactions(): Promise<string[]> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    cache = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.length > 0).slice(0, MAX)
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

/** Push one emoji to the front of the recents, newest first, without dupes. */
export function rememberReaction(emoji: string) {
  const next = [emoji, ...(cache ?? []).filter((x) => x !== emoji)].slice(0, MAX);
  cache = next;
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}

/** The quick row: recents first, then defaults, never repeating one. */
export function quickReactions(recents: string[], count = 4): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const emoji of [...recents, ...DEFAULT_REACTIONS]) {
    if (seen.has(emoji)) continue;
    seen.add(emoji);
    out.push(emoji);
    if (out.length === count) break;
  }
  return out;
}
