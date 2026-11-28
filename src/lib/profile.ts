import { supabase } from './supabase';

export type Profile = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  avatar_seed: string;
  avatar_style: string;
  is_discoverable: boolean;
  last_seen_at: string | null;
  created_at: string;
  deleted_at: string | null;
};

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export function validateHandle(h: string): string | null {
  if (!HANDLE_RE.test(h)) return 'Handle must be 3–20 chars: lowercase letters, numbers, underscores.';
  return null;
}

export async function isHandleAvailable(handle: string, excludeId?: string): Promise<boolean> {
  let q = supabase.from('profiles').select('id').eq('handle', handle);
  if (excludeId) q = q.neq('id', excludeId);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return !data;
}

export async function getMyProfile(): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export type ProfileUpdate = Partial<Pick<Profile,
  'handle' | 'display_name' | 'bio' | 'avatar_url' | 'avatar_seed' | 'avatar_style' | 'is_discoverable'
>>;

export async function updateMyProfile(patch: ProfileUpdate): Promise<Profile> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
}

export function isProfileComplete(p: Profile | null): boolean {
  if (!p) return false;
  // Auto-generated default handle looks like user_<8 hex chars>.
  const isDefaultHandle = /^user_[0-9a-f]{8}$/i.test(p.handle);
  return !isDefaultHandle && p.display_name.trim().length > 0;
}

export async function uploadAvatar(uri: string): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const ext = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
  const path = `${user.id}/avatar.${ext}`;
  const res = await fetch(uri);
  const blob = await res.blob();
  const { error } = await supabase.storage.from('avatars').upload(path, blob, {
    upsert: true,
    contentType: blob.type || 'image/jpeg',
  });
  if (error) throw error;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}
