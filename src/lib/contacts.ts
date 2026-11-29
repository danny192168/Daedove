import { supabase } from './supabase';

export type ProfileHit = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  avatar_seed: string;
  avatar_style: string;
  is_discoverable: boolean;
};

export type ContactStatus = 'none' | 'pending_out' | 'pending_in' | 'accepted' | 'declined';

export async function searchProfiles(q: string, excludeId: string): Promise<ProfileHit[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id,handle,display_name,bio,avatar_url,avatar_seed,avatar_style,is_discoverable')
    .eq('is_discoverable', true)
    .neq('id', excludeId)
    .or(`handle.ilike.%${term}%,display_name.ilike.%${term}%`)
    .limit(20);
  if (error) throw error;
  return (data ?? []) as ProfileHit[];
}

export async function getContactStatus(me: string, other: string): Promise<ContactStatus> {
  const { data, error } = await supabase
    .from('contacts')
    .select('requester_id,addressee_id,status')
    .or(`and(requester_id.eq.${me},addressee_id.eq.${other}),and(requester_id.eq.${other},addressee_id.eq.${me})`)
    .maybeSingle();
  if (error) throw error;
  if (!data) return 'none';
  if (data.status === 'accepted') return 'accepted';
  if (data.status === 'declined') return 'declined';
  // pending
  if (data.requester_id === me) return 'pending_out';
  return 'pending_in';
}

export async function sendRequest(addresseeId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { error } = await supabase.from('contacts').insert({
    requester_id: user.id,
    addressee_id: addresseeId,
    status: 'pending',
  });
  if (error) throw error;
}

export async function acceptRequest(requesterId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { error } = await supabase
    .from('contacts')
    .update({ status: 'accepted', responded_at: new Date().toISOString() })
    .eq('requester_id', requesterId)
    .eq('addressee_id', user.id);
  if (error) throw error;
}

export async function declineRequest(requesterId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { error } = await supabase
    .from('contacts')
    .update({ status: 'declined', responded_at: new Date().toISOString() })
    .eq('requester_id', requesterId)
    .eq('addressee_id', user.id);
  if (error) throw error;
}

export type IncomingRequest = {
  requester_id: string;
  created_at: string;
  profile: ProfileHit;
};

export async function listIncomingRequests(): Promise<IncomingRequest[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('contacts')
    .select('requester_id,created_at')
    .eq('addressee_id', user.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!data?.length) return [];
  const ids = data.map((r) => r.requester_id);
  const { data: profs, error: pErr } = await supabase
    .from('profiles')
    .select('id,handle,display_name,bio,avatar_url,avatar_seed,avatar_style,is_discoverable')
    .in('id', ids);
  if (pErr) throw pErr;
  const byId = new Map((profs ?? []).map((p) => [p.id, p]));
  return data
    .map((r) => {
      const p = byId.get(r.requester_id);
      if (!p) return null;
      return { requester_id: r.requester_id, created_at: r.created_at, profile: p as ProfileHit };
    })
    .filter(Boolean) as IncomingRequest[];
}

export async function listAcceptedContacts(): Promise<ProfileHit[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('contacts')
    .select('requester_id,addressee_id')
    .eq('status', 'accepted')
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  if (error) throw error;
  const otherIds = (data ?? []).map((r) =>
    r.requester_id === user.id ? r.addressee_id : r.requester_id
  );
  if (!otherIds.length) return [];
  const { data: profs, error: pErr } = await supabase
    .from('profiles')
    .select('id,handle,display_name,bio,avatar_url,avatar_seed,avatar_style,is_discoverable')
    .in('id', otherIds);
  if (pErr) throw pErr;
  return (profs ?? []) as ProfileHit[];
}
