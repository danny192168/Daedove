import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  View, TextInput, Pressable, FlatList, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { Avatar } from '@/ui/Avatar';
import { MediaBubble } from '@/ui/MediaBubble';
import { GifPicker } from '@/ui/GifPicker';
import { MessageActionsSheet } from '@/ui/MessageActionsSheet';
import { useTheme } from '@/design/theme';
import { supabase } from '@/lib/supabase';
import {
  listConversations, subscribeToConversations,
  listMessages, sendMessage, markRead, subscribeToMessages,
  searchMessages, listReactions, toggleReaction, subscribeToReactions,
  type Conversation, type Message, type ReactionSummary,
} from '@/lib/chat';
import {
  pickMedia, sendPickedMedia, sendGifMessage, mediaUrl, type GifResult,
} from '@/lib/media';
import { translateToEnglish } from '@/lib/translate';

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
  const [query, setQuery] = useState('');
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return convs;
    return convs.filter((c) => {
      const name = c.kind === 'group' ? (c.title ?? 'Group') : (c.other?.display_name ?? '');
      const handle = c.other?.handle ?? '';
      return (
        name.toLowerCase().includes(q) ||
        handle.toLowerCase().includes(q) ||
        (c.last_preview ?? '').toLowerCase().includes(q)
      );
    });
  }, [convs, query]);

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
      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
            <Text variant="display">Chats</Text>
            <View
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 8,
                marginTop: 12, minHeight: 40, paddingHorizontal: 12,
                borderRadius: 6, backgroundColor: t.colors.surface,
              }}
            >
              <MaterialIcons name="search" size={18} color={t.colors.textTertiary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search chats"
                placeholderTextColor={t.colors.textTertiary}
                style={{ flex: 1, fontSize: 15, fontFamily: 'InstrumentSans', color: t.colors.text }}
              />
            </View>
          </View>
        }
        renderItem={({ item: c }) => {
          const name = c.kind === 'group' ? (c.title ?? 'Group') : (c.other?.display_name ?? 'Unknown');
          const seed = c.kind === 'group' ? c.id : (c.other?.avatar_seed ?? 'seed');
          const url = c.kind === 'group' ? c.avatar_url : c.other?.avatar_url;
          const handle = c.kind === 'direct' && c.other?.handle ? `@${c.other.handle}` : null;
          return (
            <Pressable onPress={() => router.push(`/(app)/chats?id=${c.id}`)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 14 }}>
                <Avatar seed={seed} url={url} name={name} size={46} />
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
        }}
        ListEmptyComponent={
          <Box style={{ alignItems: 'center', marginTop: 80, paddingHorizontal: 32 }}>
            <Text variant="heading" color={t.colors.textSecondary}>
              {convs.length === 0 ? 'No chats yet' : 'No matching chats'}
            </Text>
            <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6, textAlign: 'center' }}>
              {convs.length === 0
                ? 'Find someone in People to start.'
                : 'Try a different name, handle, or word from a message.'}
            </Text>
          </Box>
        }
      />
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
  const [uploading, setUploading] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [gifsOpen, setGifsOpen] = useState(false);
  const [me, setMe] = useState<string | null>(null);
  const [otherName, setOtherName] = useState('Chat');
  const [otherSeed, setOtherSeed] = useState('seed');
  const [otherUrl, setOtherUrl] = useState<string | null>(null);

  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [actionsFor, setActionsFor] = useState<Message | null>(null);
  const [reactions, setReactions] = useState<Record<string, ReactionSummary[]>>({});
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Message[]>([]);
  const [searching, setSearching] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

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

  const loadReactions = useCallback(async () => {
    try {
      setReactions(await listReactions(convId));
    } catch {}
  }, [convId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadReactions());
    const unsub = subscribeToReactions(convId, () => { void loadReactions(); });
    return () => unsub();
  }, [convId, loadReactions]);

  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      void Promise.resolve().then(() => setSearchResults([]));
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        setSearchResults(await searchMessages(convId, q));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [convId, searchOpen, searchQuery]);

  async function handleSend() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    setReplyTo(null);
    try {
      const m = await sendMessage(convId, body, replyTo?.id ?? null);
      appendMessage(m);
    } catch (e) {
      console.warn('[CHAT] sendMessage failed:', e);
      setText(body);
    } finally {
      setSending(false);
    }
  }

  function appendMessage(m: Message) {
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }

  async function handlePick(type: 'image' | 'video') {
    setAttachOpen(false);
    setUploading(true);
    try {
      const media = await pickMedia(type);
      if (!media) return;
      appendMessage(await sendPickedMedia(convId, media));
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Try again.');
    } finally {
      setUploading(false);
    }
  }

  async function handleGif(gif: GifResult) {
    setGifsOpen(false);
    setUploading(true);
    try {
      appendMessage(await sendGifMessage(convId, gif));
    } catch (e: any) {
      Alert.alert('Could not send GIF', e?.message ?? 'Try again.');
    } finally {
      setUploading(false);
    }
  }

  function previewFor(m: Message): string {
    if (m.body?.trim()) return m.body.trim();
    if (m.kind === 'image') return 'Photo';
    if (m.kind === 'video') return 'Video';
    if (m.kind === 'gif') return m.metadata?.title ?? 'GIF';
    return 'Message';
  }

  function senderLabel(m: Message): string {
    return m.sender_id === me ? 'You' : otherName;
  }

  async function handleReact(m: Message, emoji: string) {
    setActionsFor(null);
    const hadMine = reactions[m.id]?.some((r) => r.emoji === emoji && r.mine) ?? false;
    setReactions((prev) => {
      const byEmoji = new Map((prev[m.id] ?? []).map((r) => [r.emoji, { ...r }]));
      const current = byEmoji.get(emoji) ?? { emoji, count: 0, mine: false };
      current.count = Math.max(0, current.count + (hadMine ? -1 : 1));
      current.mine = !hadMine;
      if (current.count === 0) byEmoji.delete(emoji);
      else byEmoji.set(emoji, current);
      return { ...prev, [m.id]: Array.from(byEmoji.values()) };
    });
    try {
      await toggleReaction(m.id, emoji);
      await loadReactions();
    } catch {
      await loadReactions();
      Alert.alert('Could not save reaction', 'Try again.');
    }
  }

  function handleReply(m: Message) {
    setActionsFor(null);
    setReplyTo(m);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function handleTranslate(m: Message) {
    if (!m.body?.trim()) return;
    setActionsFor(null);
    setTranslatingId(m.id);
    try {
      const translated = await translateToEnglish(m.body);
      setTranslations((prev) => ({ ...prev, [m.id]: translated }));
    } catch (e: any) {
      Alert.alert('Translation failed', e?.message ?? 'Try again.');
    } finally {
      setTranslatingId(null);
    }
  }

  function jumpToMessage(m: Message) {
    setSearchOpen(false);
    const combined = messages.some((x) => x.id === m.id)
      ? messages
      : [...messages, m].sort((a, b) => a.seq - b.seq);
    const index = combined.findIndex((x) => x.id === m.id);
    setMessages(combined);
    setHighlightId(m.id);
    setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
      } catch {
        listRef.current?.scrollToEnd({ animated: true });
      }
    }, 60);
    setTimeout(() => setHighlightId(null), 2000);
  }

  function renderMessage(m: Message) {
    const isMine = m.sender_id === me;
    const hasMedia = (m.kind === 'image' || m.kind === 'video' || m.kind === 'gif') && !!mediaUrl(m);
    const quoted = m.reply_to_id ? messages.find((x) => x.id === m.reply_to_id) : null;
    const translated = translations[m.id];
    const reactionList = reactions[m.id] ?? [];
    const highlighted = highlightId === m.id;

    return (
      <View
        style={{
          flexDirection: 'row', justifyContent: isMine ? 'flex-end' : 'flex-start',
          marginBottom: 10, paddingHorizontal: 12,
        }}
      >
        {!isMine ? <Avatar seed={otherSeed} url={otherUrl} name={otherName} size={28} /> : null}
        <View style={{ maxWidth: '78%', marginLeft: isMine ? 0 : 8, marginRight: isMine ? 8 : 0 }}>
          <Pressable
            onLongPress={() => setActionsFor(m)}
            accessibilityLabel="Message actions"
            style={{
              borderRadius: 10,
              borderWidth: highlighted ? 2 : 0,
              borderColor: highlighted ? t.colors.highlight : 'transparent',
              backgroundColor: isMine ? t.colors.accent : t.colors.surface,
            }}
          >
            <View
              style={{
                paddingHorizontal: hasMedia ? 4 : 12,
                paddingVertical: hasMedia ? 4 : 8,
                borderRadius: 10,
              }}
            >
              {quoted ? (
                <View
                  style={{
                    borderLeftWidth: 2,
                    borderLeftColor: isMine ? t.colors.onAccent : t.colors.accent,
                    paddingLeft: 8,
                    marginBottom: 6,
                    opacity: 0.8,
                  }}
                >
                  <Text variant="micro" color={isMine ? t.colors.onAccent : t.colors.textSecondary} mono>
                    {senderLabel(quoted)}
                  </Text>
                  <Text
                    variant="caption"
                    color={isMine ? t.colors.onAccent : t.colors.textSecondary}
                    numberOfLines={1}
                  >
                    {previewFor(quoted)}
                  </Text>
                </View>
              ) : null}
              {hasMedia ? (
                <MediaBubble message={m} isMine={isMine} />
              ) : (
                <Text variant="body" color={isMine ? t.colors.onAccent : t.colors.text}>
                  {m.body ?? ''}
                </Text>
              )}
              {translated ? (
                <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: isMine ? t.colors.onAccent : t.colors.hairline }}>
                  <Text variant="micro" color={isMine ? t.colors.onAccent : t.colors.textTertiary} mono>
                    Translated
                  </Text>
                  <Text
                    variant="body"
                    color={isMine ? t.colors.onAccent : t.colors.text}
                    style={{ marginTop: 2 }}
                  >
                    {translated}
                  </Text>
                </View>
              ) : null}
              <Text
                variant="micro"
                color={isMine && !hasMedia ? t.colors.onAccent : t.colors.textTertiary}
                style={{ marginTop: 2, marginHorizontal: hasMedia ? 6 : 0, opacity: hasMedia ? 1 : 0.7 }}
                mono
              >
                {translatingId === m.id
                  ? 'Translating…'
                  : new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </Pressable>

          {reactionList.length ? (
            <View
              style={{
                flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4,
                justifyContent: isMine ? 'flex-end' : 'flex-start',
              }}
            >
              {reactionList.map((r) => (
                <Pressable
                  key={r.emoji}
                  onPress={() => handleReact(m, r.emoji)}
                  accessibilityLabel={`Toggle ${r.emoji} reaction`}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 2,
                    minHeight: 26, paddingHorizontal: 8, borderRadius: 999,
                    backgroundColor: r.mine ? t.colors.accentTint : t.colors.surfaceSunk,
                  }}
                >
                  <Text variant="caption">{r.emoji}</Text>
                  <Text variant="micro" color={t.colors.textSecondary} mono>{r.count}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: t.colors.hairline }}>
        <Pressable onPress={() => router.replace('/(app)/chats')} style={{ padding: 8 }} accessibilityLabel="Back to chats">
          <Text variant="title" color={t.colors.accent}>‹</Text>
        </Pressable>
        <Pressable
          onPress={() => setSearchOpen((v) => !v)}
          accessibilityLabel="Search messages"
          style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: searchOpen ? t.colors.accentTint : 'transparent' }}
        >
          <MaterialIcons name="search" size={20} color={t.colors.textSecondary} />
        </Pressable>
        <Avatar seed={otherSeed} url={otherUrl} name={otherName} size={32} />
        <Text variant="title" style={{ flex: 1 }}>{otherName}</Text>
      </View>

      {searchOpen ? (
        <View style={{ borderBottomWidth: 1, borderBottomColor: t.colors.hairline, backgroundColor: t.colors.surface }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search in conversation"
              placeholderTextColor={t.colors.textTertiary}
              autoFocus
              style={{ flex: 1, minHeight: 36, paddingHorizontal: 10, borderRadius: 6, backgroundColor: t.colors.bg, color: t.colors.text, fontSize: 15, fontFamily: 'InstrumentSans' }}
            />
            <Pressable
              onPress={() => { setSearchOpen(false); setSearchQuery(''); setSearchResults([]); }}
              accessibilityLabel="Close message search"
              style={{ minHeight: 36, justifyContent: 'center' }}
            >
              <Text variant="caption" color={t.colors.accent}>Done</Text>
            </Pressable>
          </View>
          {searching ? (
            <View style={{ paddingVertical: 8, alignItems: 'center' }}><ActivityIndicator size="small" /></View>
          ) : null}
          {searchQuery.trim() && !searching && searchResults.length === 0 ? (
            <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
              <Text variant="caption" color={t.colors.textTertiary}>No matching messages</Text>
            </View>
          ) : null}
          {searchResults.length ? (
            <ScrollView style={{ maxHeight: 180 }} contentContainerStyle={{ paddingBottom: 4 }}>
              {searchResults.map((result) => (
                <Pressable
                  key={result.id}
                  onPress={() => jumpToMessage(result)}
                  style={{ paddingHorizontal: 20, paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.colors.hairline }}
                >
                  <Text variant="micro" color={t.colors.textTertiary} mono>{senderLabel(result)}</Text>
                  <Text variant="caption" color={t.colors.text} numberOfLines={1}>{previewFor(result)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}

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

      <View
        style={{
          borderTopWidth: 1, borderTopColor: t.colors.hairline,
          backgroundColor: t.colors.bg, paddingTop: 8,
        }}
      >
        {replyTo ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, backgroundColor: t.colors.surfaceSunk }}>
            <View style={{ flex: 1 }}>
              <Text variant="micro" color={t.colors.textSecondary} mono>Replying to {senderLabel(replyTo)}</Text>
              <Text variant="caption" color={t.colors.text} numberOfLines={1}>{previewFor(replyTo)}</Text>
            </View>
            <Pressable onPress={() => setReplyTo(null)} accessibilityLabel="Cancel reply" style={{ padding: 6 }}>
              <MaterialIcons name="close" size={18} color={t.colors.textSecondary} />
            </Pressable>
          </View>
        ) : null}
        {uploading ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 6 }}>
            <ActivityIndicator size="small" />
            <Text variant="caption" color={t.colors.textSecondary}>Uploading…</Text>
          </View>
        ) : null}
        {attachOpen ? (
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8 }}>
            <Pressable
              onPress={() => handlePick('image')}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 6,
                paddingHorizontal: 12, minHeight: 44, borderRadius: 6,
                backgroundColor: t.colors.surfaceSunk,
              }}
            >
              <MaterialIcons name="photo-library" size={18} color={t.colors.textSecondary} />
              <Text variant="caption" color={t.colors.text}>Photo</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePick('video')}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 6,
                paddingHorizontal: 12, minHeight: 44, borderRadius: 6,
                backgroundColor: t.colors.surfaceSunk,
              }}
            >
              <MaterialIcons name="video-library" size={18} color={t.colors.textSecondary} />
              <Text variant="caption" color={t.colors.text}>Video</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingBottom: 8, gap: 8, minHeight: 56 }}>
          <Pressable
            onPress={() => setAttachOpen((v) => !v)}
            accessibilityLabel="Attach media"
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 6 }}
          >
            <MaterialIcons name="attach-file" size={20} color={t.colors.textSecondary} />
          </Pressable>
          <TextInput
            ref={inputRef}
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
            onPress={() => { setAttachOpen(false); setGifsOpen(true); }}
            accessibilityLabel="Send a GIF"
            style={{ minWidth: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 6 }}
          >
            <Text variant="micro" mono color={t.colors.textSecondary}>GIF</Text>
          </Pressable>
          <Pressable
            onPress={handleSend}
            disabled={!text.trim() || sending || uploading}
            style={{
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6,
              backgroundColor: text.trim() && !uploading ? t.colors.accent : t.colors.surfaceSunk,
              minHeight: 40, justifyContent: 'center',
            }}
          >
            <Text
              variant="bodyStrong"
              color={text.trim() && !uploading ? t.colors.onAccent : t.colors.textTertiary}
            >
              Send
            </Text>
          </Pressable>
        </View>
      </View>

      <GifPicker
        visible={gifsOpen}
        onClose={() => setGifsOpen(false)}
        onSelect={handleGif}
      />

      <MessageActionsSheet
        visible={!!actionsFor}
        onClose={() => setActionsFor(null)}
        onReply={() => { if (actionsFor) handleReply(actionsFor); }}
        onReact={(emoji) => { if (actionsFor) handleReact(actionsFor, emoji); }}
        onTranslate={() => { if (actionsFor) void handleTranslate(actionsFor); }}
        canTranslate={!!actionsFor?.body?.trim()}
        translating={!!actionsFor && translatingId === actionsFor.id}
      />
    </View>
  );
}
