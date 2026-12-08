import { create } from 'zustand';

/**
 * Total unread across all conversations, published by the chats list and read
 * by the tab bar badge. Kept in a store so the tab bar (which lives in the
 * layout, outside the list) stays dumb.
 */
type UnreadStore = {
  total: number;
  setTotal: (total: number) => void;
};

export const useUnreadStore = create<UnreadStore>((set) => ({
  total: 0,
  setTotal: (total) => set({ total }),
}));
