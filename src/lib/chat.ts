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
  last_sender_id: string | null;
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

    // latest seq (+ sender, for the "You:" preview prefix)
    const { data: latestMsg } = await supabase
      .from('messages')
      .select('seq,sender_id')
      .eq('conversation_id', c.id)
      .order('seq', { ascending: false })
      .limit(1)
      .maybeSingle();
    const lastSeq = latestMsg?.seq ?? 0;
    const lastSenderId = (latestMsg as { sender_id?: string } | null)?.sender_id ?? null;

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
      last_sender_id: lastSenderId,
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

export async function listMessages(convId: string, limit = 50, beforeSeq?: number): Promise<Message[]> {
  let q = supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', convId)
    .is('deleted_at', null)
    .order('seq', { ascending: false })
    .limit(limit);
  if (beforeSeq != null) q = q.lt('seq', beforeSeq);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as Message[]).reverse();
}

/** Fetch one message (used to resolve replies that scrolled out of the window). */
export async function getMessage(id: string): Promise<Message | null> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) throw error;
  return (data as Message | null) ?? null;
}

export async function sendMessage(
  convId: string,
  body: string,
  replyToId?: string | null,
  id?: string,
  clientCreatedAt?: string,
): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  // The id is generated on the client so the optimistic bubble and the row
  // the server returns share one identity — the realtime INSERT then replaces
  // the bubble instead of drawing a second copy beside it.
  const { data, error } = await supabase
    .from('messages')
    .insert({
      ...(id ? { id } : {}),
      conversation_id: convId,
      sender_id: user.id,
      kind: 'text',
      body,
      reply_to_id: replyToId ?? null,
      ...(clientCreatedAt ? { client_created_at: clientCreatedAt } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}

/** Unsend: soft-delete for everyone. RLS only lets senders update their own rows. */
export async function deleteMessage(id: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .update({ deleted_at: new Date().toISOString(), deleted_for_all: true })
    .eq('id', id);
  if (error) throw error;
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

export type MessageSubscriptionHandlers = {
  onInsert: (m: Message) => void;
  /** Edits and unsends arrive as UPDATE rows; `deleted_at` marks unsent. */
  onUpdate?: (m: Message) => void;
  onDelete?: (id: string) => void;
};

export function subscribeToMessages(convId: string, handlers: MessageSubscriptionHandlers) {
  const channel = supabase
    .channel(uniqueTopic(`msgs:${convId}`))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convId}` }, (payload) => {
      handlers.onInsert(payload.new as Message);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convId}` }, (payload) => {
      handlers.onUpdate?.(payload.new as Message);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convId}` }, (payload) => {
      const old = payload.old as { id?: string } | null;
      if (old?.id) handlers.onDelete?.(old.id);
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export type ConversationEvent =
  /** A message was inserted; the list can update that row without a refetch. */
  | { type: 'message'; message: Message }
  /** Something the client cannot compute locally (unsend, read markers). */
  | { type: 'change' };

export function subscribeToConversations(onEvent: (event: ConversationEvent) => void) {
  const channel = supabase
    .channel(uniqueTopic('conv-list'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
      // A new message carries everything the list needs — preview, sender,
      // time — so the row updates the instant it lands instead of waiting for
      // the (much heavier) conversation refetch. Edits and unsends do not, so
      // they fall back to the refetch.
      if (payload.eventType === 'INSERT') {
        onEvent({ type: 'message', message: payload.new as Message });
      } else {
        onEvent({ type: 'change' });
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => {
      onEvent({ type: 'change' });
    })
    // Keeps the unread badge honest after markRead moves last_read_seq.
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversation_members' }, () => {
      onEvent({ type: 'change' });
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

/**
 * Move a conversation to the top of a cached list and refresh its preview from
 * a message that just arrived.
 *
 * This is the whole point of the message event: the row is patched in place, so
 * the list never sits on a stale preview while the N+1 `listConversations` query
 * runs. A conversation that is not in the cache is left alone — the refetch will
 * discover it (a brand-new thread).
 */
export function applyMessageToList(
  list: Conversation[] | undefined,
  message: Message,
  opts: { preview: string; unread: boolean }
): Conversation[] | undefined {
  if (!list?.length) return list;
  const current = list.find((c) => c.id === message.conversation_id);
  if (!current) return list;

  const next: Conversation = {
    ...current,
    last_preview: opts.preview,
    last_message_at: message.created_at ?? current.last_message_at,
    last_sender_id: message.sender_id,
    last_seq: message.seq > 0 ? message.seq : current.last_seq,
    unread: opts.unread ? current.unread + 1 : current.unread,
  };
  return [next, ...list.filter((c) => c.id !== current.id)];
}

// --- Read receipts (direct chats only) -------------------------------------

export type MemberSeq = { read: number; delivered: number };

/** Latest read/delivered markers for the *other* member of a direct chat. */
export async function getOtherMemberSeq(convId: string, me: string): Promise<MemberSeq | null> {
  const { data } = await supabase
    .from('conversation_members')
    .select('user_id,last_read_seq,last_delivered_seq')
    .eq('conversation_id', convId)
    .is('left_at', null)
    .neq('user_id', me)
    .maybeSingle();
  if (!data) return null;
  return {
    read: (data as any).last_read_seq ?? 0,
    delivered: (data as any).last_delivered_seq ?? 0,
  };
}

/** Fires whenever any member's read/delivered marker in this conversation changes. */
export function subscribeToReceipts(
  convId: string,
  onChange: (member: { userId: string; read: number; delivered: number }) => void
) {
  const channel = supabase
    .channel(uniqueTopic(`receipts:${convId}`))
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'conversation_members', filter: `conversation_id=eq.${convId}` },
      (payload) => {
        const row = payload.new as { user_id?: string; last_read_seq?: number; last_delivered_seq?: number };
        if (!row?.user_id) return;
        onChange({
          userId: row.user_id,
          read: row.last_read_seq ?? 0,
          delivered: row.last_delivered_seq ?? 0,
        });
      }
    )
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

export async function listReactions(convId: string, messageIds?: string[]): Promise<Record<string, ReactionSummary[]>> {
  let ids: string[];
  if (messageIds) {
    ids = messageIds;
  } else {
    const { data: msgs, error: mErr } = await supabase
      .from('messages')
      .select('id')
      .eq('conversation_id', convId);
    if (mErr) throw mErr;
    ids = (msgs ?? []).map((m) => m.id);
  }
  if (!ids.length) return {};

  const { data: { user } } = await supabase.auth.getUser();

  // PostgREST puts `in.(...)` in the query string, so asking for every message
  // in a long thread at once overflows the URL and the request fails outright.
  // Batches keep each request small; reactions on old threads still resolve.
  const BATCH = 100;
  const grouped: Record<string, Record<string, ReactionSummary>> = {};
  for (let i = 0; i < ids.length; i += BATCH) {
    const { data, error } = await supabase
      .from('message_reactions')
      .select('message_id,user_id,emoji')
      .in('message_id', ids.slice(i, i + BATCH));
    if (error) throw error;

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
  }
  return Object.fromEntries(
    Object.entries(grouped).map(([id, byEmoji]) => [id, Object.values(byEmoji)])
  );
}

/**
 * A reaction is a single answer, not a collection: one emoji per person per
 * message. Tapping the emoji you already chose removes it; tapping a different
 * one replaces your previous choice instead of adding a second.
 *
 * The unique constraint on (message_id, user_id) in 0009 enforces the same rule
 * server-side, so two devices cannot end up in a state the UI cannot draw.
 */
export async function toggleReaction(messageId: string, emoji: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');

  const { data: existing, error: readError } = await supabase
    .from('message_reactions')
    .select('emoji')
    .eq('message_id', messageId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (readError) throw readError;

  // Same emoji again → un-react.
  if (existing?.emoji === emoji) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', user.id);
    if (error) throw error;
    return;
  }

  // A different emoji → take the old choice back, then place the new one. Two
  // statements instead of an upsert so the swap works whether or not the
  // (message_id, user_id) constraint from 0009 has been applied yet.
  if (existing) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', user.id);
    if (error) throw error;
  }

  const { error } = await supabase
    .from('message_reactions')
    .insert({ message_id: messageId, user_id: user.id, emoji });
  if (error) throw error;
}

export function subscribeToReactions(convId: string, onChange: (messageId: string | null) => void) {
  const channel = supabase
    .channel(uniqueTopic(`reactions:${convId}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'message_reactions' },
      (payload) => {
        // Refreshing one message keeps the request tiny and avoids clobbering
        // reactions for rows that are not in the current window.
        const row = (payload.new ?? payload.old) as { message_id?: string } | null;
        onChange(typeof row?.message_id === 'string' ? row.message_id : null);
      }
    )
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

// Typing indicators use Supabase Realtime Broadcast on a per-conversation
// channel: `typing:<conversationId>`. Nothing is written to Postgres, so there
// is no history to clean up and no extra polling.
//
// Broadcast delivery is routed by topic name, so the topic must be byte-for-byte
// identical on every client. That is why this does not go through uniqueTopic():
// a per-client suffix (`typing:<id>:3` vs `typing:<id>:5`) would silently put
// each device on its own channel and no one would ever see a typing indicator.
//
// One channel per conversation is kept per client instead, with a listener set
// so repeated mounts reuse it rather than colliding on a duplicate topic.
export type TypingChannel = {
  send: (typing: boolean, name?: string) => Promise<void>;
  unsubscribe: () => void;
};

type TypingListener = (users: Map<string, { name: string }>) => void;

type TypingHub = {
  channel: ReturnType<typeof supabase.channel>;
  listeners: Set<TypingListener>;
  users: Map<string, { name: string }>;
  meId: string | null;
  subscribed: boolean;
};

const typingHubs = new Map<string, TypingHub>();

function getTypingHub(convId: string): TypingHub {
  const topic = `typing:${convId}`;
  const existing = typingHubs.get(topic);
  if (existing) return existing;

  const hub: TypingHub = {
    channel: null as unknown as TypingHub['channel'],
    listeners: new Set(),
    users: new Map(),
    meId: null,
    subscribed: false,
  };

  hub.channel = supabase
    .channel(topic)
    .on('broadcast', { event: 'typing' }, (message) => {
      // Supabase delivers the whole broadcast envelope ({ type, event, payload })
      // rather than the payload itself, so unwrap it before reading fields.
      const envelope = message as {
        payload?: { user_id?: string; name?: string; typing?: boolean } | null;
      } | null;
      const raw = envelope?.payload;
      if (!raw || !raw.user_id) return;
      const next = new Map(hub.users);
      if (raw.typing) next.set(raw.user_id, { name: raw.name ?? '' });
      else next.delete(raw.user_id);
      hub.users = next;
      for (const listener of hub.listeners) listener(next);
    })
    .subscribe((status) => {
      hub.subscribed = status === 'SUBSCRIBED';
    });

  typingHubs.set(topic, hub);
  return hub;
}

export function subscribeToTyping(convId: string, onTyping: TypingListener): TypingChannel {
  const hub = getTypingHub(convId);
  hub.listeners.add(onTyping);
  // Hand a late subscriber whatever is already known so it is not blank.
  if (hub.users.size > 0) onTyping(new Map(hub.users));

  async function send(typing: boolean, name = '') {
    if (!hub.subscribed) return;
    if (!hub.meId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      hub.meId = user.id;
    }
    await hub.channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: hub.meId, name, typing },
    });
  }

  return {
    send,
    unsubscribe: () => {
      hub.listeners.delete(onTyping);
      if (hub.listeners.size > 0) return;
      // Last listener gone: clear the indicator for the other side. The channel
      // itself stays subscribed for the life of the app. Removing and
      // re-creating it on every visit races supabase.channel(), which hands
      // back the still-subscribed channel and silently drops the new listener.
      void send(false, '');
    },
  };
}
