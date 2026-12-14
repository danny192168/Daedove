import { Platform } from 'react-native';

import { supabase } from './supabase';
import { env } from './env';

/**
 * Browser push notifications.
 *
 * The phone uses Expo's push service (`notifications.ts`). A browser has no Expo
 * token: it has a service-worker subscription that only the VAPID key pair can
 * talk to. The subscription is stored in `push_tokens` with `platform = 'web'`,
 * exactly where the Expo token goes, so the database trigger has one place to
 * look — the token column just holds the subscription JSON instead of a string.
 *
 * Delivery is the `web-push` Edge Function's job (`supabase/functions/web-push`),
 * because signing and encrypting a Web Push payload needs the private key and
 * that must never reach a client.
 */

export type WebPushState =
  /** Not a browser, or this browser cannot do Web Push. */
  | 'unsupported'
  /** No VAPID key configured, so there is nothing to subscribe to. */
  | 'unconfigured'
  /** The user blocked notifications for this origin. */
  | 'denied'
  /** Supported and permitted, but not subscribed yet. */
  | 'idle'
  /** This browser will receive notifications. */
  | 'subscribed';

export function isWebPushSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  if (!env.vapidPublicKey) return false;
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}

/** The worker is registered lazily: a browser that never opts in never runs it. */
async function worker(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration();
  return existing ?? navigator.serviceWorker.register('/sw.js');
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function getWebPushState(): Promise<WebPushState> {
  if (!isWebPushSupported()) {
    return Platform.OS === 'web' && !env.vapidPublicKey ? 'unconfigured' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  return (await currentSubscription()) ? 'subscribed' : 'idle';
}

/**
 * Ask permission, subscribe, and store the subscription for this account.
 *
 * Must be called from a user gesture: browsers ignore a permission request that
 * arrives without one.
 */
export async function enableWebPush(): Promise<boolean> {
  if (!isWebPushSupported()) return false;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;

  const registration = await worker();
  await navigator.serviceWorker.ready;

  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      // Every push must be shown as a notification; browsers refuse silent ones.
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(env.vapidPublicKey),
    }));

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase.from('push_tokens').upsert(
    {
      user_id: user.id,
      token: JSON.stringify(subscription.toJSON()),
      platform: 'web',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,token' }
  );
  if (error) throw error;
  return true;
}

/** Forget this browser: drop the row, then hand the subscription back. */
export async function disableWebPush(): Promise<void> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const subscription = await currentSubscription();
    if (!subscription) return;
    await supabase.from('push_tokens').delete().eq('token', JSON.stringify(subscription.toJSON()));
    await subscription.unsubscribe();
  } catch {
    // Best effort: a stale row is harmless, the sender prunes 404/410 endpoints.
  }
}
