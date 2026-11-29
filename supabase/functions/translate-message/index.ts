// @ts-nocheck — Deno Edge Function runtime, not part of the Expo TypeScript project.
// Server-side Gemini translation. The API key stays in Supabase Edge Function secrets.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MODEL = 'gemini-3.5-flash-lite';
const MAX_TEXT_LENGTH = 8000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Verify the Supabase session before spending Gemini quota.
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

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'Translation is not configured' }, 500);

  const { text, target } = await req.json().catch(() => ({}));
  if (typeof text !== 'string') return json({ error: 'text must be a string' }, 400);
  const source = text.trim();
  if (!source) return json({ error: 'text is required' }, 400);
  if (source.length > MAX_TEXT_LENGTH) {
    return json({ error: `text must be under ${MAX_TEXT_LENGTH} characters` }, 413);
  }

  const targetLanguage = target === 'ko' ? 'ko' : 'en';
  const languageName = targetLanguage === 'ko' ? 'Korean' : 'English';

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text:
                  `Translate the following chat message into natural ${languageName}. ` +
                  'Return only the translation, with no quotes, notes, or explanation.\n\n' +
                  source,
              },
            ],
          },
        ],
        generationConfig: { temperature: 0 },
      }),
    }
  );
  if (!res.ok) return json({ error: `Translation failed (${res.status})` }, 502);

  const gemini = await res.json();
  const translated = String(gemini?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
  if (!translated) return json({ error: 'Translation came back empty' }, 502);

  return json({ translation: translated });
});
