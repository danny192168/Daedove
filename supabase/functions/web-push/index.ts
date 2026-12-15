// @ts-nocheck — Deno Edge Function runtime, not part of the Expo TypeScript project.
// Web Push sender. The VAPID private key stays in Supabase Edge Function secrets.
//
// The `messages` trigger (`0008_web_push.sql`) posts every web subscription for
// the conversation here, authenticated with a shared secret rather than a JWT:
// the caller is the database, not a user.
import webpush from 'npm:web-push@3.6.7';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const sharedSecret = Deno.env.get('WEB_PUSH_SECRET');
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:hello@daedove.citcs.site';
  if (!sharedSecret || !publicKey || !privateKey) {
    return json({ error: 'Web push is not configured' }, 500);
  }

  let body: {
    secret?: string;
    subscriptions?: string[];
    notification?: {
      title?: string;
      body?: string;
      conversationId?: string;
      messageId?: string;
      route?: string;
    };
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  if (body.secret !== sharedSecret) return json({ error: 'Forbidden' }, 403);

  const subscriptions = (body.subscriptions ?? []).filter((s) => typeof s === 'string' && s);
  if (subscriptions.length === 0) return json({ sent: 0 });

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const note = body.notification ?? {};
  const payload = JSON.stringify({
    title: note.title ?? 'Daedove',
    body: note.body ?? 'New message',
    conversationId: note.conversationId ?? null,
    messageId: note.messageId ?? null,
    route: note.route ?? null,
  });

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  let sent = 0;
  const stale: string[] = [];

  await Promise.all(
    subscriptions.map(async (raw) => {
      try {
        const subscription = JSON.parse(raw);
        await webpush.sendNotification(subscription, payload);
        sent += 1;
      } catch (error) {
        // 404/410 mean the browser threw the subscription away (uninstalled,
        // cleared data, revoked). Those rows must not be retried forever.
        const status = error?.statusCode;
        if (status === 404 || status === 410) stale.push(raw);
        else console.error('web push failed:', status, error?.body ?? error);
      }
    })
  );

  // Prune dead subscriptions. A failure here is cosmetic — the trigger skips
  // them again next time.
  if (supabaseUrl && serviceKey) {
    await Promise.all(
      stale.map((raw) =>
        fetch(
          `${supabaseUrl}/rest/v1/push_tokens?platform=eq.web&token=eq.${encodeURIComponent(raw)}`,
          {
            method: 'DELETE',
            headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
          }
        ).catch(() => {})
      )
    );
  }

  return json({ sent, stale: stale.length });
});
