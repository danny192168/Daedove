import { supabase } from './supabase';

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  site_name: string | null;
  image_url: string | null;
};

export async function getLinkPreview(url: string): Promise<LinkPreview | null> {
  const { data, error } = await supabase.functions.invoke('link-preview', {
    body: { url },
  });
  if (error) throw new Error(error.message || 'Could not load link preview');
  const p = (data as { preview?: LinkPreview } | null)?.preview;
  if (!p || (!p.title && !p.description && !p.image_url)) return null;
  return p;
}
