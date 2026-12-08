import { useSyncExternalStore } from 'react';

import { AppState } from 'react-native';
import { supabase } from './supabase';

/**
 * App-wide presence: "who is online right now".
 *
 * Opt-in per user. The toggle lives in Settings → Privacy and is persisted in
 * auth user_metadata (`show_online`), so it syncs across the user's devices.
 * Presence is ephemeral and carries no history — we only ever answer "is this
 * user connected right now", never "when were they last seen".
 *
 * Implementation: one shared Realtime channel (`presence:online`) for the
 * whole app, with the user id as the presence key. `track`/`untrack` follow
 * the foreground lifecycle — a backgrounded or killed app goes offline
 * automatically, and so does a user who opts out.
 */

const CHANNEL = 'presence:online';

type Listener = () => void;

let onlineIds = new Set<string>();
const listeners = new Set<Listener>();

let channel: ReturnType<typeof supabase.channel> | null = null;
let meId: string | null = null;
let tracking = false;
let appActive = AppState.currentState === 'active';
let subscribePromise: Promise<void> | null = null;

function emit() {
  for (const l of listeners) l();
}

function setOnlineFromState(state: Record<string, unknown>) {
  onlineIds = new Set(Object.keys(state));
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const getSnapshot = () => onlineIds;

/** Subscribe to the set of online user ids. */
export function useOnlineUsers(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Convenience hook for a single user. */
export function useIsOnline(userId: string | null | undefined): boolean {
  const all = useOnlineUsers();
  return !!userId && all.has(userId);
}

/** Read the caller's own opt-in flag. Defaults to true (opt-out model). */
export async function isPresenceEnabled(): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.user_metadata?.show_online !== false;
}

/** Persist the caller's opt-in flag and apply it immediately. */
export async function setPresenceEnabled(enabled: boolean) {
  const { error } = await supabase.auth.updateUser({ data: { show_online: enabled } });
  if (error) throw error;
  await syncPresence();
}

async function ensureChannel(): Promise<void> {
  if (channel) return;
  if (!subscribePromise) {
    if (!meId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      meId = user?.id ?? null;
    }
    if (!meId) return;
    const ch = supabase.channel(CHANNEL, { config: { presence: { key: meId } } });
    subscribePromise = new Promise<void>((resolve) => {
      ch.on('presence', { event: 'sync' }, () => {
        setOnlineFromState(ch.presenceState() as Record<string, unknown>);
      }).subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve();
      });
    });
    channel = ch;
  }
  return subscribePromise;
}

/** Re-evaluate whether we should be tracked and apply it. */
export async function syncPresence(): Promise<void> {
  try {
    if (!meId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      meId = user?.id ?? null;
    }
    if (!meId) return;

    const enabled = await isPresenceEnabled();
    if (!enabled || !appActive) {
      if (tracking && channel) {
        try {
          await channel.untrack();
        } catch {
          // already gone — fine
        }
        tracking = false;
      }
      return;
    }

    await ensureChannel();
    if (channel && !tracking) {
      await channel.track({ user_id: meId, at: new Date().toISOString() });
      tracking = true;
    }
  } catch {
    // Presence is best-effort. A failure here must never break the app.
  }
}

/**
 * Wire presence to the app lifecycle. Call once from the authenticated root.
 * Returns a cleanup for unmount (sign-out / leaving the app group).
 */
export function startPresence(): () => void {
  void syncPresence();
  const sub = AppState.addEventListener('change', (state) => {
    appActive = state === 'active';
    void syncPresence();
  });
  return () => {
    sub.remove();
    if (channel) {
      const ch = channel;
      channel = null;
      subscribePromise = null;
      meId = null;
      tracking = false;
      onlineIds = new Set();
      emit();
      void ch.untrack().finally(() => {
        void supabase.removeChannel(ch);
      });
    }
  };
}
