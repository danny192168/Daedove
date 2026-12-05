import { supabase } from './supabase';

export type Conversation = {
  id: string;
  kind: 'direct' | 'group';
  title: string | null;
  avatar_url: string | null;
  created_by: string | null;
  disappearing_seconds: number | null;
  last_message_at: string | null;
  last_preview: string | null;
  created_at: string;
  // derived
  other?: { id: string; handle: string; display_name: string; avatar_url: string | null; avatar_seed: string; avatar_style: string } | null;
  last_seq: number;
  unread: number;
  my_last_read_seq: number;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  seq: number;
  kind: string;
  body: string | null;
  reply_to_id: string | null;
  edited_at: string | null;
  deleted_at: string | null;
  deleted_for_all: boolean;
  expires_at: string | null;
  metadata: any;
  client_created_at: string;
  created_at: string;
};

export async function getOrCreateDirectConversation(otherId: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_direct_conversation', { other_user_id: otherId });
  if (error) throw error;
  return data as string;
}

export async function listConversations(me: string): Promise<Conversation[]> {
  // my memberships
  const { data: memberships, error: mErr } = await supabase
    .from('conversation_members')
    .select('conversation_id,last_read_seq')
    .eq('user_id', me)
    .is('left_at', null);
  if (mErr) throw mErr;
  const convIds = (memberships ?? []).map((m) => m.conversation_id);
  const readSeqMap = new Map((memberships ?? []).map((m) => [m.conversation_id, m.last_read_seq]));
  if (!convIds.length) return [];

  const { data: convs, error: cErr } = await supabase
    .from('conversations')
    .select('*')
    .in('id', convIds)
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (cErr) throw cErr;

  // For each, get other member profile (direct) and latest seq + unread count.
  const results: Conversation[] = [];
  await Promise.all((convs ?? []).map(async (c) => {
    // other member
    let other = null;
    if (c.kind === 'direct') {
      const { data: members } = await supabase
        .from('conversation_members')
        .select('user_id')
        .eq('conversation_id', c.id)
        .is('left_at', null)
        .neq('user_id', me);
      const otherId = members?.[0]?.user_id;
      if (otherId) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('id,handle,display_name,avatar_url,avatar_seed,avatar_style')
          .eq('id', otherId)
          .maybeSingle();
        if (prof) other = prof as any;
      }
    }

    // latest seq
    const { data: latestMsg } = await supabase
      .from('messages')
      .select('seq')
      .eq('conversation_id', c.id)
      .order('seq', { ascending: false })
      .limit(1)
      .maybeSingle();
    const lastSeq = latestMsg?.seq ?? 0;

    // unread count
    const myRead = readSeqMap.get(c.id) ?? 0;
    let unread = 0;
    if (lastSeq > myRead) {
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', c.id)
        .gt('seq', myRead);
      unread = count ?? 0;
    }

    results.push({
      ...(c as any),
      other,
      last_seq: lastSeq,
      unread,
      my_last_read_seq: myRead,
    });
  }));

  // sort by last_message_at desc (already, but re-sort after async)
  results.sort((a, b) => {
    const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return tb - ta;
  });
  return results;
}

export async function listMessages(convId: string, limit = 50): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', convId)
    .is('deleted_at', null)
    .order('seq', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as Message[]).reverse();
}

export async function sendMessage(convId: string, body: string, replyToId?: string | null): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convId,
      sender_id: user.id,
      kind: 'text',
      body,
      reply_to_id: replyToId ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}

export async function markRead(convId: string, seq: number): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from('conversation_members')
    .update({ last_read_seq: seq, last_delivered_seq: seq })
    .eq('conversation_id', convId)
    .eq('user_id', user.id);
}

// Each subscription needs a unique topic. Supabase returns the existing channel
// for a duplicate topic, and adding callbacks after subscribe() throws.
let channelSeq = 0;
function uniqueTopic(base: string) {
  channelSeq += 1;
  return `${base}:${channelSeq}`;
}

export function subscribeToMessages(convId: string, onInsert: (m: Message) => void) {
  const channel = supabase
    .channel(uniqueTopic(`msgs:${convId}`))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convId}` }, (payload) => {
      onInsert(payload.new as Message);
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export function subscribeToConversations(onUpdate: () => void) {
  const channel = supabase
    .channel(uniqueTopic('conv-list'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => onUpdate())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => onUpdate())
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export async function searchMessages(convId: string, query: string, limit = 30): Promise<Message[]> {
  const escaped = query.replace(/[\\%_]/g, '\\$&');
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', convId)
    .is('deleted_at', null)
    .ilike('body', `%${escaped}%`)
    .order('seq', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as Message[]).reverse();
}

export type ReactionSummary = { emoji: string; count: number; mine: boolean };

export async function listReactions(convId: string): Promise<Record<string, ReactionSummary[]>> {
  const { data: msgs, error: mErr } = await supabase
    .from('messages')
    .select('id')
    .eq('conversation_id', convId);
  if (mErr) throw mErr;
  const ids = (msgs ?? []).map((m) => m.id);
  if (!ids.length) return {};

  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('message_reactions')
    .select('message_id,user_id,emoji')
    .in('message_id', ids);
  if (error) throw error;

  const grouped: Record<string, Record<string, ReactionSummary>> = {};
  for (const r of data ?? []) {
    if (!grouped[r.message_id]) grouped[r.message_id] = {};
    const current = grouped[r.message_id][r.emoji] ?? {
      emoji: r.emoji,
      count: 0,
      mine: false,
    };
    current.count += 1;
    if (r.user_id === user?.id) current.mine = true;
    grouped[r.message_id][r.emoji] = current;
  }
  return Object.fromEntries(
    Object.entries(grouped).map(([id, byEmoji]) => [id, Object.values(byEmoji)])
  );
}

export async function toggleReaction(messageId: string, emoji: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { data: existing } = await supabase
    .from('message_reactions')
    .select('user_id')
    .eq('message_id', messageId)
    .eq('emoji', emoji)
    .eq('user_id', user.id)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('emoji', emoji)
      .eq('user_id', user.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('message_reactions')
      .insert({ message_id: messageId, user_id: user.id, emoji });
    if (error) throw error;
  }
}

export function subscribeToReactions(convId: string, onChange: () => void) {
  const channel = supabase
    .channel(uniqueTopic(`reactions:${convId}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'message_reactions' },
      () => onChange()
    )
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

// Typing indicators use Supabase Realtime Broadcast on a per-conversation
// channel: `typing:<conversationId>`. Nothing is written to Postgres, so there
// is no history to clean up and no extra polling. A single subscribed channel
// is reused for both listening and sending.
export type TypingChannel = {
  send: (typing: boolean, name?: string) => Promise<void>;
  unsubscribe: () => void;
};

export function subscribeToTyping(
  convId: string,
  onTyping: (users: Map<string, { name: string }>) => void
): TypingChannel {
  const channel = supabase.channel(uniqueTopic(`typing:${convId}`));
  let current = new Map<string, { name: string }>();
  let meId: string | null = null;
  let subscribed = false;

  channel
    .on('broadcast', { event: 'typing' }, (payload) => {
      const raw = payload as { user_id?: string; name?: string; typing?: boolean } | null;
      if (!raw || !raw.user_id) return;
      const next = new Map(current);
      if (raw.typing) next.set(raw.user_id, { name: raw.name ?? '' });
      else next.delete(raw.user_id);
      current = next;
      onTyping(current);
    })
    .subscribe((status) => {
      subscribed = status === 'SUBSCRIBED';
    });

  async function sendTypingOnChannel(typing: boolean, name: string) {
    if (!subscribed || !meId) return;
    await channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: meId, name, typing },
    });
  }

  return {
    send: async (typing: boolean, name = '') => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      meId = user.id;
      return sendTypingOnChannel(typing, name);
    },
    unsubscribe: () => {
      void sendTypingOnChannel(false, '');
      supabase.removeChannel(channel);
    },
  };
}
