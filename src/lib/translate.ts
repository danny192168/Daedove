import { supabase } from './supabase';
import type { Language } from '@/i18n/language';

/**
 * Translate a chat message into the selected app language. Results are cached
 * in Postgres so repeat taps do not spend Gemini quota.
 */
export async function translateMessage(text: string, target: Language): Promise<string> {
  const source = text.trim();
  if (!source) return '';
  // v2 invalidates partial translations cached before output-completeness checks.
  const key = `v2:${target}:${source}`;

  const { data: cached } = await supabase
    .from('translation_cache')
    .select('translated_text')
    .eq('key', key)
    .maybeSingle();
  if (cached?.translated_text) return cached.translated_text as string;

  const { data, error } = await supabase.functions.invoke('translate-message', {
    body: { text: source, target },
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