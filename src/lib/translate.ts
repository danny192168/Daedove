import { supabase } from './supabase';
import { env } from './env';

const MODEL = 'gemini-3.5-flash-lite';

/**
 * Translate a chat message into English. Results are cached in Postgres so
 * repeat taps do not spend Gemini quota.
 */
export async function translateToEnglish(text: string): Promise<string> {
  const source = text.trim();
  if (!source) return '';
  const key = `en:${source}`;

  const { data: cached } = await supabase
    .from('translation_cache')
    .select('translated_text')
    .eq('key', key)
    .maybeSingle();
  if (cached?.translated_text) return cached.translated_text as string;

  if (!env.geminiKey) throw new Error('Translation is not configured.');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(
      env.geminiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text:
              'Translate the following chat message into natural English. ' +
              'Return only the translation, with no quotes, notes, or explanation.\n\n' +
              source,
          }],
        }],
        generationConfig: { temperature: 0 },
      }),
    }
  );
  if (!res.ok) throw new Error(`Translation failed (${res.status}).`);
  const json = await res.json();
  const translated = String(json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
  if (!translated) throw new Error('Translation came back empty.');

  // RLS permits inserts only; a duplicate just means another device cached it first.
  await supabase.from('translation_cache').insert({
    key,
    translated_text: translated,
    provider: 'gemini',
  });
  return translated;
}
