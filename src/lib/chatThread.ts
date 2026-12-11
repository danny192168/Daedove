import { create } from 'zustand';

/**
 * Which visit to a conversation the user has closed.
 *
 * A conversation is an `id` param on the chats tab, not its own navigation
 * entry, so closing it means clearing a local flag rather than popping the
 * navigator — `back()` on a tab route can pop the tab itself and land on the
 * launcher. Both the chats screen and the tab bar read this one key so the
 * floating capsule disappears the instant the thread opens and returns the
 * instant it closes, with no effect-driven flash in between.
 */
type ChatThreadState = {
  /** `id:openedAt` of the most recently dismissed conversation. */
  dismissedKey: string | null;
  dismiss: (key: string) => void;
};

export const useChatThread = create<ChatThreadState>((set) => ({
  dismissedKey: null,
  dismiss: (dismissedKey) => set({ dismissedKey }),
}));

/**
 * A per-open token carried in the conversation params.
 *
 * Two visits to the same chat produce different tokens, so closing a thread and
 * opening it again re-shows it even though the `id` param is unchanged.
 */
export function chatOpenToken() {
  return String(Date.now());
}

/** The key a conversation is tracked by: stable per visit, not per chat. */
export function chatThreadKey(params: { id?: string; t?: string } | null | undefined) {
  if (!params?.id) return null;
  return `${params.id}:${params.t ?? ''}`;
}
