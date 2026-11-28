import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, TextInput, Pressable, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { Avatar } from '@/ui/Avatar';
import { useTheme } from '@/design/theme';
import { supabase } from '@/lib/supabase';
import {
  listConversations, subscribeToConversations,
  listMessages, sendMessage, markRead, subscribeToMessages,
  type Conversation, type Message,
} from '@/lib/chat';

export default function Chats() {
  const params = useLocalSearchParams<{ id?: string }>();
  const chatId = params.id;

  // If chatId is present, render chat view
  if (chatId) {
    return <ChatView convId={chatId} />;
  }

  return <ChatsList />;
}

// ---------- Chats List ----------
function ChatsList() {
  const t = useTheme();
  const [me, setMe] = useState<string | null>(null);
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!me) return;
    try {
      const c = await listConversations(me);
      setConvs(c);
    } catch {}
    setLoading(false);
  }, [me]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setMe(user?.id ?? null);
    })();
  }, []);

  useEffect(() => {
    if (!me) return;
    void Promise.resolve().then(() => load());
    const unsub = subscribeToConversations(() => load());
    return () => unsub();
  }, [me, load]);

  if (loading) {
    return (
      <Screen padded={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <Text variant="display">Chats</Text>
      </View>
      {convs.length === 0 ? (
        <Box style={{ alignItems: 'center', marginTop: 80 }}>
          <Text variant="heading" color={t.colors.textSecondary}>No chats yet</Text>
          <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6, textAlign: 'center' }}>
            Find someone in People to start.
          </Text>
        </Box>
      ) : (
        convs.map((c) => {
          const name = c.kind === 'group' ? (c.title ?? 'Group') : (c.other?.display_name ?? 'Unknown');
          const seed = c.kind === 'group' ? (c.id) : (c.other?.avatar_seed ?? 'seed');
          const url = c.kind === 'group' ? c.avatar_url : c.other?.avatar_url;
          const handle = c.kind === 'direct' ? `@${c.other?.handle}` : null;
          return (
            <Pressable key={c.id} onPress={() => router.push(`/(app)/chats?id=${c.id}`)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 14 }}>
                <Avatar seed={seed} url={url} size={46} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Text variant="title">{name}</Text>
                    {c.last_message_at ? (
                      <Text variant="micro" color={t.colors.textTertiary} mono>
                        {new Date(c.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    ) : null}
                  </View>
                  {handle ? <Text variant="micro" color={t.colors.textTertiary}>{handle}</Text> : null}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <Text variant="body" color={t.colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
                      {c.last_preview ?? 'No messages yet'}
                    </Text>
                    {c.unread > 0 ? (
                      <View style={{
                        minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, marginLeft: 8,
                        backgroundColor: t.colors.accent, alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text variant="micro" color={t.colors.onAccent} style={{ fontSize: 10 }}>{c.unread}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
              <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: 80 }} />
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

// ---------- Chat View ----------
function ChatView({ convId }: { convId: string }) {
  const t = useTheme();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [me, setMe] = useState<string | null>(null);
  const [otherName, setOtherName] = useState('Chat');
  const [otherSeed, setOtherSeed] = useState('seed');
  const [otherUrl, setOtherUrl] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setMe(user?.id ?? null);
      const { data: conv } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', convId)
        .maybeSingle();
      if (conv?.kind === 'direct') {
        const { data: members } = await supabase
          .from('conversation_members')
          .select('user_id')
          .eq('conversation_id', convId)
          .is('left_at', null)
          .neq('user_id', user?.id);
        const otherId = members?.[0]?.user_id;
        if (otherId) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('display_name,avatar_seed,avatar_url')
            .eq('id', otherId)
            .maybeSingle();
          if (prof) {
            setOtherName(prof.display_name);
            setOtherSeed(prof.avatar_seed);
            setOtherUrl(prof.avatar_url);
          }
        }
      } else if (conv?.title) {
        setOtherName(conv.title);
      }
    })();
  }, [convId]);

  const loadMessages = useCallback(async () => {
    try {
      const msgs = await listMessages(convId, 50);
      setMessages(msgs);
      if (msgs.length) {
        const last = msgs[msgs.length - 1];
        markRead(convId, last.seq).catch(() => {});
      }
    } catch {}
    setLoading(false);
  }, [convId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadMessages());
    const unsub = subscribeToMessages(convId, (m) => {
      setMessages((prev) => {
        if (prev.some((x) => x.id === m.id)) return prev;
        return [...prev, m];
      });
      markRead(convId, m.seq).catch(() => {});
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    });
    return () => unsub();
  }, [convId, loadMessages]);

  useEffect(() => {
    if (!loading && messages.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
  }, [loading, messages.length]);

  async function handleSend() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    try {
      const m = await sendMessage(convId, body);
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (e) {
      console.warn('[CHAT] sendMessage failed:', e);
      setText(body);
    } finally {
      setSending(false);
    }
  }

  function renderMessage(m: Message) {
    const isMine = m.sender_id === me;
    return (
      <View style={{ flexDirection: 'row', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 8, paddingHorizontal: 12 }}>
        {!isMine ? <Avatar seed={otherSeed} url={otherUrl} size={28} /> : null}
        <View style={{
          maxWidth: '78%', marginLeft: isMine ? 0 : 8, marginRight: isMine ? 8 : 0,
          paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
          backgroundColor: isMine ? t.colors.accent : t.colors.surface,
        }}>
          <Text variant="body" color={isMine ? t.colors.onAccent : t.colors.text}>{m.body}</Text>
          <Text variant="micro" color={isMine ? t.colors.onAccent : t.colors.textTertiary} style={{ marginTop: 2, opacity: 0.7 }} mono>
            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: t.colors.hairline }}>
        <Pressable onPress={() => router.replace('/(app)/chats')} style={{ padding: 8 }}>
          <Text variant="title" color={t.colors.accent}>‹</Text>
        </Pressable>
        <Avatar seed={otherSeed} url={otherUrl} size={32} />
        <Text variant="title" style={{ flex: 1 }}>{otherName}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => renderMessage(item)}
          contentContainerStyle={{ paddingVertical: 12 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Text variant="caption" color={t.colors.textTertiary}>No messages yet</Text>
            </View>
          }
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, gap: 8, borderTopWidth: 1, borderTopColor: t.colors.hairline, backgroundColor: t.colors.bg, minHeight: 56 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message"
          placeholderTextColor={t.colors.textTertiary}
          multiline
          style={{
            flex: 1, minHeight: 40, maxHeight: 120, paddingHorizontal: 12, paddingVertical: 8,
            borderRadius: 6, backgroundColor: t.colors.surface, color: t.colors.text,
            fontSize: 15, fontFamily: 'InstrumentSans',
          }}
        />
        <Pressable
          onPress={handleSend}
          disabled={!text.trim() || sending}
          style={{
            paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6,
            backgroundColor: text.trim() ? t.colors.accent : t.colors.surfaceSunk,
            minHeight: 40, justifyContent: 'center',
          }}
        >
          <Text variant="bodyStrong" color={text.trim() ? t.colors.onAccent : t.colors.textTertiary}>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}
