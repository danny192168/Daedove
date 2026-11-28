// @ts-nocheck — Deno Edge Function runtime, not part of the Expo TypeScript project.
// Signed Cloudinary upload credentials for Daedove chat media.
// The API secret stays in Supabase Edge Function secrets and never reaches the app.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Verify the Supabase session before issuing any signature.
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return json({ error: 'Missing bearer token' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!supabaseUrl || !anonKey) return json({ error: 'Supabase is not configured' }, 500);

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey },
  });
  if (!userRes.ok) return json({ error: 'Invalid session' }, 401);
  const user = await userRes.json();
  if (!user?.id) return json({ error: 'Invalid session' }, 401);

  const { mediaType } = await req.json().catch(() => ({}));
  const resourceType = mediaType === 'video' ? 'video' : mediaType === 'image' ? 'image' : null;
  if (!resourceType) return json({ error: 'mediaType must be "image" or "video"' }, 400);

  const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');
  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME') ?? 'dxbpb73i3';
  if (!apiKey || !apiSecret) {
    return json({ error: 'Cloudinary signing is not configured' }, 500);
  }

  // All uploads are namespaced to the signed-in user; the client cannot choose a path.
  const publicId = `daedove/${user.id}/${crypto.randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);

  // Cloudinary signs alphabetically sorted key=value pairs, then appends the secret.
  const toSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = await sha1Hex(toSign);

  return json({ timestamp, signature, public_id: publicId, api_key: apiKey, cloud_name: cloudName });
});
