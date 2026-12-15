import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
      // An open app says everything a banner would: the thread is already on
      // screen, or the chat list has already moved the row to the top. Buzzing
      // on top of that is noise, so a foregrounded app stays quiet.
      if (AppState.currentState === 'active' || (activeConversationId && convId === activeConversationId)) {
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

const CHANNEL_VERSION = '2';
const CHANNEL_VERSION_KEY = 'daedove.notification-channel';

/**
 * Android decides a notification's sound from its channel, and a channel's
 * configuration is frozen the moment it is created — `setNotificationChannelAsync`
 * only ever updates an existing channel's name and description. The `messages`
 * channel was created without a sound, so every push since has been silent no
 * matter what the payload asked for.
 *
 * The only way to give an existing channel a sound is to delete it and build it
 * again. That happens once, gated by a stored version: recreating it on every
 * launch would override whatever the user chose in system settings, and a new
 * channel id would silently drop pushes on builds that do not know it yet.
 */
async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;

  const config: Notifications.NotificationChannelInput = {
    name: 'Messages',
    description: 'New messages and connection requests',
    importance: AndroidImportance.HIGH,
    lightColor: '#C63624',
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 250, 250, 250],
  };

  const applied = await AsyncStorage.getItem(CHANNEL_VERSION_KEY).catch(() => null);
  if (applied !== CHANNEL_VERSION) {
    await Notifications.deleteNotificationChannelAsync(MESSAGES_CHANNEL).catch(() => {});
  }

  await Notifications.setNotificationChannelAsync(MESSAGES_CHANNEL, config);

  if (applied !== CHANNEL_VERSION) {
    await AsyncStorage.setItem(CHANNEL_VERSION_KEY, CHANNEL_VERSION).catch(() => {});
  }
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
    const route = typeof data.route === 'string' ? data.route : null;
    if (convId) openConversation(convId);
    // Connection requests and acceptances carry `/people` instead of a chat id.
    // Typed routes cannot enumerate paths that arrive in a payload, hence the
    // cast.
    else if (route) router.push(route as never);
    Notifications.clearLastNotificationResponse();
  }

  const last = Notifications.getLastNotificationResponse();
  if (last?.notification) redirect(last.notification);

  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    redirect(response.notification);
  });
  return () => sub.remove();
}
