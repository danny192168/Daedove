import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { router } from 'expo-router';

import { supabase } from './supabase';
import { chatOpenToken } from './chatThread';

/**
 * Push notifications.
 *
 * The APK talks to Expo's push service; the database trigger in
 * `0007_push_notifications.sql` sends the actual requests to exp.host whenever
 * a message is inserted. This module's job is only to obtain the Expo push
 * token, keep it in `push_tokens`, and route a tap to the right conversation.
 *
 * Delivery requires the app to be a development/production build (not Expo Go)
 * and the EAS project to have FCM credentials uploaded for Android.
 */

export const MESSAGES_CHANNEL = 'messages';

/** Conversation currently on screen, so its own pushes don't interrupt. */
let activeConversationId: string | null = null;

export function setActiveConversationId(id: string | null) {
  activeConversationId = id;
}

// Web has no Expo push token and no native notification handler; the web app
// uses a service worker registered by `webPush.ts` instead. Everything here is
// therefore native-only and must not be called in a browser.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const convId = notification.request.content.data?.conversationId;
      // Someone already looking at the thread does not need a banner about it.
      if (activeConversationId && convId === activeConversationId) {
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}

let registration: Promise<boolean> | null = null;

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(MESSAGES_CHANNEL, {
    name: 'Messages',
    description: 'New messages from your conversations',
    importance: AndroidImportance.HIGH,
    lightColor: '#C63624',
    vibrationPattern: [0, 250, 250, 250],
  });
}

/**
 * Ask permission (once), fetch the Expo push token, and upsert it for the
 * signed-in user. Safe to call on every app start; it is cheap after the
 * first permission grant and skips silently on simulators/no permission.
 */
export function registerPushToken(): Promise<boolean> {
  // A browser has no Expo push token to register; `webPush.ts` subscribes to
  // Web Push separately.
  if (Platform.OS === 'web') return Promise.resolve(false);
  if (registration) return registration;

  registration = (async () => {
    if (!Device.isDevice) return false;

    // The Android 13 permission prompt only appears after a channel exists.
    await ensureAndroidChannel();

    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return false;

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('[PUSH] No EAS projectId in app config');
      return false;
    }

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Session not ready yet (or signed out) — allow a later attempt.
      registration = null;
      return false;
    }

    const { error } = await supabase.from('push_tokens').upsert(
      {
        user_id: user.id,
        token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,token' }
    );
    if (error) throw error;
    return true;
  })()
    .catch((e) => {
      // A missing FCM setup or a flaky network should never break the app.
      console.warn('[PUSH] registration failed:', e);
      registration = null;
      return false;
    });

  return registration;
}

/** Drop the current device token on sign-out so the account stops buzzing. */
export async function unregisterPushToken(): Promise<void> {
  if (Platform.OS === 'web') {
    // A browser keeps its subscription in the same table, so it has to be
    // removed the same way — otherwise the next account inherits the buzz.
    const { disableWebPush } = await import('./webPush');
    await disableWebPush();
    return;
  }
  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {
    // Best effort.
  } finally {
    // The next account to sign in on this device must register again.
    registration = null;
  }
}

function openConversation(convId: string) {
  router.push({
    pathname: '/(app)/chats',
    params: { id: convId, t: chatOpenToken() },
  });
}

/**
 * Listen for notification taps (including the one that cold-started the app)
 * and open the conversation they point at. Call once in the root layout.
 */
export function observeNotificationResponses(): () => void {
  // Web Push clicks are handled by the service worker (`public/sw.js`), which
  // navigates the tab to the conversation URL itself.
  if (Platform.OS === 'web') return () => {};

  function redirect(notification: Notifications.Notification) {
    const data = notification.request.content.data ?? {};
    const convId = typeof data.conversationId === 'string' ? data.conversationId : null;
    if (convId) openConversation(convId);
    Notifications.clearLastNotificationResponse();
  }

  const last = Notifications.getLastNotificationResponse();
  if (last?.notification) redirect(last.notification);

  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    redirect(response.notification);
  });
  return () => sub.remove();
}
