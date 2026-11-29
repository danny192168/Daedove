// @ts-nocheck — Deno Edge Function runtime, not part of the Expo TypeScript project.
// Server-side GIPHY search. The API key stays in Supabase Edge Function secrets.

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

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

  const apiKey = Deno.env.get('GIPHY_KEY');
  if (!apiKey) return json({ error: 'GIF search is not configured' }, 500);

  const { query } = await req.json().catch(() => ({}));
  const q = typeof query === 'string' ? query.trim() : '';
  if (!q) return json({ results: [] });

  const url =
    `https://api.giphy.com/v2/search?q=${encodeURIComponent(q)}` +
    `&key=${encodeURIComponent(apiKey)}` +
    '&client_key=daedove&limit=16&media_filter=gif,tinygif';

  const res = await fetch(url);
  if (!res.ok) return json({ error: `GIF search failed (${res.status})` }, 502);

  const payload = await res.json();
  const results = (payload?.results ?? []).map((r: any) => {
    const gif = r.media_formats?.gif ?? r.media_formats?.tinygif;
    const tiny = r.media_formats?.tinygif ?? gif;
    return {
      id: r.id ?? gif?.url,
      title: r.title ?? 'GIF',
      url: gif?.url,
      previewUrl: tiny?.url,
      width: gif?.dimensions?.[0] ?? tiny?.dimensions?.[0] ?? 240,
      height: gif?.dimensions?.[1] ?? tiny?.dimensions?.[1] ?? 200,
    };
  }).filter((g: any) => !!g.url);

  return json({ results });
});