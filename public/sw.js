/* Daedove web push service worker.
 *
 * The server side is `supabase/functions/web-push`, which encrypts a payload the
 * browser's push service delivers here. This file only has to do two things:
 * show the notification, and send the reader to the right conversation when it
 * is clicked. It is served from /sw.js, so it must stay dependency-free.
 */

self.addEventListener('install', () => {
  // A new worker should take over as soon as it is ready; there is no cached
  // shell to wait for.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  const conversationId = payload.conversationId || null;
  const title = payload.title || 'Daedove';
  const body = payload.body || 'New message';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon.png',
      // One notification per conversation: a busy thread replaces its own card
      // instead of stacking a dozen.
      tag: conversationId ? `conv:${conversationId}` : undefined,
      data: { conversationId },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const conversationId = event.notification.data && event.notification.data.conversationId;
  const target = conversationId
    ? `/chats?id=${encodeURIComponent(conversationId)}&t=${Date.now()}`
    : '/chats';

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        // Reuse the tab the reader already has open rather than opening another.
        if ('navigate' in client) {
          await client.navigate(target);
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })()
  );
});
