import * as ImageManipulator from 'expo-image-manipulator';
import { File } from 'expo-file-system';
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
  if (!HANDLE_RE.test(h)) return 'onboarding.handleInvalid';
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
  if (!user) throw new Error('errors.notSignedIn');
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
  if (!user) throw new Error('errors.notSignedIn');

  // Resize down to a reasonable avatar size so profile pictures load fast and
  // don't eat storage/bandwidth on every render.
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 512, height: 512 } }],
    { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
  );

  // Read the resized file straight off disk. `fetch(file://…).blob()` returns
  // an empty body in React Native, which uploaded a 0-byte object and made
  // the new avatar fail to decode — the card then fell back to initials.
  const bytes = await new File(manipulated.uri).arrayBuffer();

  const path = `${user.id}/avatar.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, bytes, {
    upsert: true,
    contentType: 'image/jpeg',
  });
  if (error) throw error;

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  // The path is stable (re-uploads overwrite it), so stamp the URL: without
  // this every client keeps showing its cached copy of the previous photo.
  return `${data.publicUrl}?v=${Date.now()}`;
}
