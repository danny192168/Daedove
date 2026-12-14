import { Platform, useWindowDimensions } from 'react-native';

/** At or above this width the app switches from phone layout to two panes. */
export const WIDE_BREAKPOINT = 1024;

/** Width of the vertical tab rail that replaces the floating capsule. */
export const RAIL_WIDTH = 68;

/** Width of the conversation list when it shares the screen with a thread. */
export const LIST_PANE_WIDTH = 340;

/**
 * Widest the message column gets inside the thread pane. Past this, a bubble
 * that stretches to the window edge stops reading as a conversation.
 */
export const THREAD_MAX_WIDTH = 860;

/**
 * Whether the app should use its desktop layout.
 *
 * Native is always the phone layout — an iPad in landscape gets the same
 * single-column app, because every screen is designed for a thumb. Only a
 * browser window has a mouse, a keyboard and room for two panes.
 */
export function useWideLayout() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_BREAKPOINT;
}
