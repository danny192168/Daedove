/* Daedove web push service worker.
 *
 * The server side is `supabase/functions/web-push`, which encrypts a payload the
 * browser's push service delivers here. This file has to do three things: stay
 * quiet while the reader already has the app open, show the notification
 * otherwise, and send the reader to the right place when it is clicked. It is
 * served from /sw.js, so it must stay dependency-free.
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
  const route = payload.route || null;
  const title = payload.title || 'Daedove';
  const body = payload.body || 'New message';

  event.waitUntil(
    (async () => {
      // The open tab already shows the message — the thread itself, or the chat
      // list moving the row to the top. A banner on top of that is noise, so a
      // visible window suppresses the notification entirely. Only a backgrounded
      // or closed tab gets buzzed.
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const looking = windows.some(
        (client) => client.focused && client.visibilityState === 'visible'
      );
      if (looking) return;

      await self.registration.showNotification(title, {
        body,
        icon: '/icon.png',
        // Sound comes from the OS; `silent: false` is the only control a page
        // has over it.
        silent: false,
        // One notification per conversation: a busy thread replaces its own card
        // instead of stacking a dozen.
        tag: conversationId ? `conv:${conversationId}` : 'daedove',
        data: { conversationId, route },
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const conversationId = data.conversationId;
  const route = data.route;

  const target = conversationId
    ? `/chats?id=${encodeURIComponent(conversationId)}&t=${Date.now()}`
    : route
      ? route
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
