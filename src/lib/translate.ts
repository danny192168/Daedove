import { supabase } from './supabase';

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

  const { data, error } = await supabase.functions.invoke('translate-message', {
    body: { text: source },
  });
  if (error) throw new Error(error.message || 'Translation failed.');
  const translated = String(data?.translation ?? '').trim();
  if (!translated) throw new Error('Translation came back empty.');

  // RLS permits inserts only; a duplicate just means another device cached it first.
  await supabase.from('translation_cache').insert({
    key,
    translated_text: translated,
    provider: 'gemini',
  });
  return translated;
}
