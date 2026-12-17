import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  TextInput,
  FlatList,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Keyboard,
  RefreshControl,
  StyleSheet,
  BackHandler,
  Platform,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Crypto from 'expo-crypto';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import Svg, { Circle } from 'react-native-svg';
import { Screen } from '@/ui/Screen';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { Text } from '@/ui/Text';
import { Icon, type IconName } from '@/ui/Icon';
import { DoveMark } from '@/ui/DoveMark';
import { familyFor, hasHangul, TABBAR_FLOAT } from '@/design/tokens';
import { LIST_PANE_WIDTH, THREAD_MAX_WIDTH, useWideLayout } from '@/lib/layout';
import { Avatar } from '@/ui/Avatar';
import { IconButton } from '@/ui/IconButton';
import { LinkifiedText } from '@/ui/LinkifiedText';
import { LinkPreviewCard } from '@/ui/LinkPreviewCard';
import { Field } from '@/ui/Field';
import { ListRow } from '@/ui/ListRow';
import { EmptyState } from '@/ui/EmptyState';
import { Pressable } from '@/ui/Pressable';
import { MediaBubble, MediaGallery } from '@/ui/MediaBubble';
import { GifPicker } from '@/ui/GifPicker';
import { MessageActionsSheet } from '@/ui/MessageActionsSheet';
import { SkeletonChatList, SkeletonList, SkeletonPulse } from '@/ui/Skeleton';
import { useTheme } from '@/design/theme';
import { useLanguage, type Language } from '@/i18n/language';
import { supabase } from '@/lib/supabase';
import {
  listConversations, subscribeToConversations, applyMessageToList,
  listMessages, sendMessage, markRead, subscribeToMessages,
  searchMessages, listReactions, toggleReaction, subscribeToReactions,
  subscribeToTyping, getOtherMemberSeq, subscribeToReceipts, deleteMessage, getMessage,
  type Conversation, type Message, type ReactionSummary, type MemberSeq,
} from '@/lib/chat';
import { useUnreadStore } from '@/lib/unread';
import { useOnlineUsers, useIsOnline } from '@/lib/presence';
import { setActiveConversationId } from '@/lib/notifications';
import {
  pickMediaBatch, uploadMedia, sendMediaMessage, sendGifMessage, messageMediaItems,
  MAX_BATCH_MEDIA, type GifResult, type PickedMedia, type UploadedMedia,
} from '@/lib/media';
import { translateMessage } from '@/lib/translate';
import { firstUrl } from '@/lib/links';
import { hydrateQuery, persistQuery } from '@/lib/queryPersist';
import { getCachedUserId, setCachedUserId } from '@/lib/session';
import { rememberReaction } from '@/lib/reactionRecents';
import { useChatThread, chatOpenToken, chatThreadKey } from '@/lib/chatThread';

function formatClock(iso: string, language: Language) {
  return new Date(iso).toLocaleTimeString(language === 'ko' ? 'ko-KR' : 'en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatListTime(iso: string | null, language: Language) {
  if (!iso) return null;
  const d = new Date(iso);
  const now = new Date();
  const locale = language === 'ko' ? 'ko-KR' : 'en-US';
  if (d.toDateString() === now.toDateString()) return formatClock(iso, language);
  const days = (now.getTime() - d.getTime()) / 86_400_000;
  if (days < 7) return d.toLocaleDateString(locale, { weekday: 'short' });
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

function withinGroup(a: Message, b: Message) {
  return a.sender_id === b.sender_id &&
    Math.abs(new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) < 5 * 60_000;
}

/**
 * Insert or replace one message while keeping the thread in `seq` order.
 *
 * Used for three paths that used to race each other: the optimistic bubble,
 * its realtime INSERT, and the mutation's own response. All three carry the
 * same client-generated id now, so this collapses them into one row instead
 * of briefly showing two.
 */
function mergeMessage(list: Message[], m: Message): Message[] {
  const without = list.filter((x) => x.id !== m.id);
  if (!m.seq || m.seq <= 0) return [...without, m];
  const idx = without.findIndex((x) => x.seq > m.seq);
  if (idx === -1) return [...without, m];
  return [...without.slice(0, idx), m, ...without.slice(idx)];
}

const REPLY_SWIPE = 64;

/**
 * Swipe a bubble to the right to reply, the way native chat apps do.
 *
 * The gesture is horizontal-only (`failOffsetY` hands vertical drags back to
 * the list, so scrolling still works) and a reply glyph fades in behind the
 * bubble as it moves, so the affordance is visible before the user commits.
 */
function SwipeToReply({
  onReply,
  disabled = false,
  children,
}: {
  onReply: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const translateX = useSharedValue(0);

  const fire = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onReply();
  }, [onReply]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        // Claim once the finger is clearly travelling sideways; leaving a
        // vertical margin keeps the FlatList's scroll and long-press intact.
        .activeOffsetX([-12, 12])
        .failOffsetY([-18, 18])
        .onUpdate((e) => {
          // Shared values are mutable by design; the React Compiler lint rule
          // treats anything captured by a hook as immutable.
          // eslint-disable-next-line react-hooks/immutability
          translateX.value = e.translationX > 0
            ? Math.min(e.translationX, REPLY_SWIPE * 1.25)
            : 0;
        })
        .onEnd((e) => {
          if (e.translationX >= REPLY_SWIPE * 0.75) runOnJS(fire)();
        })
        .onFinalize(() => {
          // eslint-disable-next-line react-hooks/immutability
          translateX.value = withSpring(0, { damping: 20, stiffness: 260 });
        }),
    [fire, translateX],
  );

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, 24], [0, 1], Extrapolation.CLAMP),
    transform: [
      { scale: interpolate(translateX.value, [0, REPLY_SWIPE], [0.7, 1], Extrapolation.CLAMP) },
    ],
  }));

  // Browsers already have native horizontal drag semantics (back/forward,
  // text selection) and the pan recogniser competes with touch scrolling in
  // mobile PWAs. Hover/keyboard actions cover the desktop affordance, so the
  // swipe gesture is native-only.
  if (Platform.OS === 'web' || disabled) return <View>{children}</View>;

  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 8,
            top: 0,
            bottom: 0,
            justifyContent: 'center',
          },
          hintStyle,
        ]}
      >
        <Icon name="reply" size={20} color={t.colors.accent} strokeWidth={1.8} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={contentStyle}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const HoverView = View as unknown as React.ComponentType<
  Omit<React.ComponentProps<typeof View>, 'onFocus' | 'onBlur'> & {
    onPointerEnter?: () => void;
    onPointerLeave?: () => void;
    onFocus?: (e: { target: { matches?: (selector: string) => boolean } | null }) => void;
    onBlur?: (e: { currentTarget: { contains?: (node: unknown) => boolean } | null; relatedTarget?: unknown }) => void;
  }
>;

/** Pointer/keyboard-only hover region. On phones this is just a plain View. */
function HoverRegion({
  onChange,
  style,
  children,
}: {
  onChange: (active: boolean) => void;
  style?: React.ComponentProps<typeof View>['style'];
  children: React.ReactNode;
}) {
  if (Platform.OS !== 'web') return <View style={style}>{children}</View>;
  return (
    <HoverView
      style={style}
      onPointerEnter={() => onChange(true)}
      onPointerLeave={() => onChange(false)}
      onFocus={(e) => {
        // Only keyboard focus should reveal the toolbar; a mouse click focuses
        // a button too, and :focus-visible is the browser's own distinction.
        if (e.target?.matches?.(':focus-visible')) onChange(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget?.contains?.(e.relatedTarget)) onChange(false);
      }}
    >
      {children}
    </HoverView>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.colors.hairline,
      }}
    >
      <Icon name={icon} size={16} color={t.colors.textSecondary} />
    </Pressable>
  );
}

type QueueStatus = 'ready' | 'preparing' | 'uploading' | 'done' | 'error';

type QueuedMedia = PickedMedia & {
  key: string;
  status: QueueStatus;
  /** Real upload percentage; null while compressing / before bytes move. */
  progress: number | null;
  uploaded?: UploadedMedia;
  error?: string;
};

function UploadRing({
  status,
  progress,
  size = 40,
}: {
  status: QueueStatus;
  progress: number | null;
  size?: number;
}) {
  const t = useTheme();
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, progress ?? 0));

  if (status === 'done') {
    return (
      <View
        style={{
          width: 26, height: 26, borderRadius: 13,
          alignItems: 'center', justifyContent: 'center',
          backgroundColor: t.colors.accentStrong,
        }}
      >
        <Icon name="tick" size={15} color="#FFFFFF" strokeWidth={2.4} />
      </View>
    );
  }

  if (status === 'preparing') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="small" color="#FFFFFF" />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View
        accessibilityLabel="Upload failed"
        style={{
          width: 28, height: 28, borderRadius: 14,
          alignItems: 'center', justifyContent: 'center',
          backgroundColor: t.colors.accentStrong,
        }}
      >
        <Text variant="caption" color="#FFFFFF" style={{ fontWeight: '700' }}>!</Text>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.30)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#FFFFFF"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c - (c * pct) / 100}
          strokeLinecap="round"
        />
      </Svg>
      <Text variant="micro" color="#FFFFFF" mono style={{ fontSize: 9, lineHeight: 11 }}>
        {Math.round(pct)}
      </Text>
    </View>
  );
}

function UnreadPill({ count }: { count: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        minWidth: 22,
        height: 22,
        borderRadius: 11,
        paddingHorizontal: 7,
        backgroundColor: t.colors.accentStrong,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="micro" color={t.colors.onAccent} mono style={{ fontSize: 11 }}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

const EMPTY_CONVERSATIONS: Conversation[] = [];
const EMPTY_REACTIONS: Record<string, ReactionSummary[]> = {};

export default function Chats() {
  const params = useLocalSearchParams<{ id?: string; name?: string; seed?: string; url?: string; t?: string }>();
  const t = useTheme();
  const wide = useWideLayout();
  const dismissedKey = useChatThread((s) => s.dismissedKey);
  const dismiss = useChatThread((s) => s.dismiss);

  // Closing must never go through navigator history: a conversation is the
  // chats tab with an `id` param, so a `back()` can pop the tab itself and
  // leave the user staring at the launcher. Dismissal is a local flag keyed by
  // the instant the thread was opened, which is also what makes reopening the
  // same chat — a fresh `t` — work.
  const openKey = chatThreadKey(params);
  const threadId = params.id && openKey !== dismissedKey ? params.id : null;

  // Desktop keeps the list on screen and puts the thread beside it, so
  // switching conversations is a click rather than a navigation.
  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View
          style={{
            width: LIST_PANE_WIDTH,
            borderRightWidth: StyleSheet.hairlineWidth,
            borderRightColor: t.colors.hairline,
          }}
        >
          <ChatsList pane wide activeId={threadId} openId={threadId} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', backgroundColor: t.colors.bg }}>
          {threadId && openKey ? (
            <View style={{ flex: 1, width: '100%', maxWidth: THREAD_MAX_WIDTH }}>
              <ChatView
                key={threadId}
                convId={threadId}
                initialName={params.name}
                initialSeed={params.seed}
                initialUrl={params.url}
                onClose={() => dismiss(openKey)}
              />
            </View>
          ) : (
            <ThreadEmpty />
          )}
        </View>
      </View>
    );
  }

  if (params.id && openKey && threadId) {
    return (
      <ChatView
        key={threadId}
        convId={threadId}
        initialName={params.name}
        initialSeed={params.seed}
        initialUrl={params.url}
        onClose={() => dismiss(openKey)}
      />
    );
  }
  return <ChatsList openId={threadId} />;
}

/**
 * The right pane before anything is chosen: the app's own mark on paper, one
 * line of instruction, nothing else. It exists so the second column never
 * looks like a broken screen on desktop.
 */
function ThreadEmpty() {
  const t = useTheme();
  const { t: tr } = useLanguage();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        backgroundColor: t.colors.bg,
      }}
    >
      <DoveMark size={30} />
      <Text
        variant="micro"
        color={t.colors.textTertiary}
        style={{ letterSpacing: 1.6, textTransform: 'uppercase', textAlign: 'center' }}
      >
        {tr('chats.selectConversation')}
      </Text>
    </View>
  );
}

// ---------- Chats List ----------

/**
 * The one line a conversation row shows for a message. Shared by the list's
 * live patcher and the thread's own reply header so both always agree.
 */
function messagePreview(m: Message, tr: (key: string) => string): string {
  if (m.body?.trim()) return m.body.trim();
  if (m.kind === 'image') return tr('chats.photo');
  if (m.kind === 'video') return tr('chats.video');
  if (m.kind === 'gif') return m.metadata?.title ?? tr('chats.gif');
  if (m.kind === 'album') {
    const n = messageMediaItems(m).length;
    return n > 1 ? `${tr('chats.album')} · ${n}` : tr('chats.album');
  }
  return tr('chats.message');
}

function ChatsList({
  pane = false,
  wide = false,
  activeId = null,
  openId = null,
}: {
  /** Rendered in the desktop list column instead of owning the screen. */
  pane?: boolean;
  /** Desktop: selecting a row replaces the open thread instead of pushing. */
  wide?: boolean;
  /** Conversation currently open in the thread pane, if any. */
  activeId?: string | null;
  /** Conversation whose thread is on screen right now (either layout). */
  openId?: string | null;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { t: tr, language } = useLanguage();
  const setUnreadTotal = useUnreadStore((s) => s.setTotal);
  const online = useOnlineUsers();
  const queryClient = useQueryClient();
  const [me, setMe] = useState<string | null>(getCachedUserId());
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const conversations = useQuery<Conversation[], Error>({
    queryKey: ['conversations', me],
    queryFn: () => listConversations(me as string),
    enabled: !!me,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: (previous) => previous,
    // Coming back from a thread must show the cleared (or new) row without a
    // pull-to-refresh; the cached list paints first and refreshes underneath.
    refetchOnMount: 'always',
  });

  const convs = conversations.data ?? EMPTY_CONVERSATIONS;
  const loading = !me || (conversations.isLoading && !conversations.data);

  // Restore the last conversation list instantly, then refresh in the
  // background; keep the on-disk copy in step with what is on screen.
  useEffect(() => {
    if (!me) return;
    void hydrateQuery<Conversation[]>(queryClient, ['conversations', me]);
  }, [me, queryClient]);

  useEffect(() => {
    if (!me) return;
    persistQuery(['conversations', me], conversations.data);
  }, [me, conversations.data]);

  useEffect(() => {
    if (me) return;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCachedUserId(user?.id ?? null);
      setMe(getCachedUserId());
    })();
  }, [me]);

  useEffect(() => {
    if (!me) return;
    const unsub = subscribeToConversations((event) => {
      // A new message patches the row in place — preview, sender, time and
      // ordering all come from the row itself, so the list is correct the
      // instant it lands instead of after a round-trip. Everything else
      // (unsend, read markers, new members) still needs a refetch.
      if (event.type === 'message') {
        const m = event.message;
        const cached = queryClient.getQueryData<Conversation[]>(['conversations', me]);
        // A brand-new thread cannot be patched into a list that has never seen
        // it, so it falls through to the refetch that discovers it.
        if (cached?.some((c) => c.id === m.conversation_id)) {
          queryClient.setQueryData<Conversation[]>(['conversations', me], (prev) =>
            applyMessageToList(prev, m, {
              preview: messagePreview(m, tr),
              // A message in the thread the user is looking at is already read.
              unread: m.sender_id !== me && m.conversation_id !== openId,
            })
          );
          return;
        }
      }
      // Cached rows stay on screen while the refetch swaps in fresh data.
      void queryClient.invalidateQueries({ queryKey: ['conversations', me] });
    });
    return () => unsub();
  }, [me, queryClient, openId, tr]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await conversations.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [conversations]);

  // Publish the total unread count for the tab-bar badge. Kept alive after
  // unmount so the badge still shows while inside a conversation.
  useEffect(() => {
    setUnreadTotal(convs.reduce((sum, c) => sum + c.unread, 0));
  }, [convs, setUnreadTotal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return convs;
    return convs.filter((c) => {
      const name = c.kind === 'group' ? (c.title ?? tr('chats.group')) : (c.other?.display_name ?? '');
      const handle = c.other?.handle ?? '';
      return (
        name.toLowerCase().includes(q) ||
        handle.toLowerCase().includes(q) ||
        (c.last_preview ?? '').toLowerCase().includes(q)
      );
    });
  }, [convs, query, tr]);

  if (loading) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <ScreenHeader title={tr('chats.title')} />
        </View>
        <SkeletonChatList count={9} />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: pane ? 16 : 24 + TABBAR_FLOAT + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={t.colors.accent}
            colors={[t.colors.accent]}
          />
        }
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 }}>
            <ScreenHeader
              title={tr('chats.title')}
              action={
                <IconButton
                  icon="edit"
                  variant="surface"
                  size={19}
                  label={tr('chats.newChatA11y')}
                  onPress={() => router.push('/(app)/people')}
                />
              }
            />
            <Field
              icon="search"
              value={query}
              onChangeText={setQuery}
              placeholder={tr('chats.searchPlaceholder')}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              trailing={
                query ? (
                  <Pressable onPress={() => setQuery('')} accessibilityLabel={tr('chats.clearSearchA11y')} style={{ padding: 6 }}>
                    <Icon name="close" size={18} color={t.colors.textTertiary} />
                  </Pressable>
                ) : null
              }
            />
          </View>
        }
        renderItem={({ item: c }) => {
          const name = c.kind === 'group' ? (c.title ?? tr('chats.group')) : (c.other?.display_name ?? tr('chats.unknown'));
          const seed = c.kind === 'group' ? c.id : (c.other?.avatar_seed ?? 'seed');
          const url = c.kind === 'group' ? c.avatar_url : c.other?.avatar_url;
          const peerOnline = c.kind === 'direct' && !!c.other?.id && online.has(c.other.id);
          const youPrefix = c.last_sender_id && me && c.last_sender_id === me ? `${tr('chats.you')}: ` : '';
          const unread = c.unread > 0;
          const selected = wide && c.id === activeId;
          return (
            <ListRow
              avatar={
                <Avatar
                  seed={seed}
                  url={url}
                  name={name}
                  size={52}
                  presence={peerOnline ? 'online' : null}
                  ringColor={selected ? t.colors.surfaceSunk : t.colors.bg}
                />
              }
              title={name}
              meta={formatListTime(c.last_message_at, language)}
              preview={`${youPrefix}${c.last_preview ?? tr('chats.noMessagesYet')}`}
              emphasized={unread}
              selected={selected}
              rule={false}
              trailing={unread ? <UnreadPill count={c.unread} /> : null}
              accessibilityLabel={
                [
                  c.unread ? tr('chats.unreadA11y', { name, count: c.unread }) : name,
                  peerOnline ? tr('presence.online') : null,
                ].filter(Boolean).join(', ')
              }
              onPress={() => {
                // Desktop swaps the thread pane in place; a push would grow the
                // history and make the back gesture close a conversation the
                // user simply clicked past.
                const next = { id: c.id, name, seed, url: url ?? '', t: chatOpenToken() };
                if (wide) router.setParams(next);
                else router.push({ pathname: '/(app)/chats', params: next });
              }}
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title={convs.length === 0 ? tr('chats.noChatsYet') : tr('chats.noMatchingChats')}
            caption={
              convs.length === 0
                ? tr('chats.noChatsCaption')
                : tr('chats.noMatchingChatsCaption')
            }
            actionLabel={convs.length === 0 ? tr('chats.findPeople') : undefined}
            onAction={convs.length === 0 ? () => router.push('/(app)/people') : undefined}
          />
        }
      />
    </Screen>
  );
}

// ---------- Chat View ----------
function ChatView({
  convId,
  initialName,
  initialSeed,
  initialUrl,
  onClose,
}: {
  convId: string;
  initialName?: string;
  initialSeed?: string;
  initialUrl?: string;
  /** Dismisses the thread without touching navigator history. */
  onClose: () => void;
}) {
  const t = useTheme();
  const { t: tr, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [me, setMe] = useState<string | null>(getCachedUserId());

  const query = useQuery<Message[], Error>({
    queryKey: ['messages', convId],
    queryFn: () => listMessages(convId, 50),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const messages = useMemo(() => query.data ?? [], [query.data]);
  const loading = (query.isLoading && !query.data) || !me;

  /** Older history loaded by scrolling up; false once the thread start is reached. */
  const [hasOlder, setHasOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);

  /**
   * Reactions live in the query cache rather than local state, so they are
   * written to disk and paint with the thread on the next open instead of
   * fading in a second later.
   */
  const reactionsQuery = useQuery<Record<string, ReactionSummary[]>, Error>({
    queryKey: ['reactions', convId],
    queryFn: () => listReactions(convId, messages.slice(-150).map((m) => m.id)),
    enabled: messages.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
  const reactions = reactionsQuery.data ?? EMPTY_REACTIONS;

  useEffect(() => {
    void hydrateQuery<Record<string, ReactionSummary[]>>(queryClient, ['reactions', convId]);
  }, [convId, queryClient]);

  useEffect(() => {
    persistQuery(['reactions', convId], reactionsQuery.data);
  }, [convId, reactionsQuery.data]);

  // Show the saved thread immediately on cold start, then reconcile.
  useEffect(() => {
    void hydrateQuery<Message[]>(queryClient, ['messages', convId]);
  }, [convId, queryClient]);

  // A push about the thread you are reading should not interrupt you.
  useEffect(() => {
    setActiveConversationId(convId);
    return () => setActiveConversationId(null);
  }, [convId]);

  useEffect(() => {
    if (!query.data) return;
    persistQuery(
      ['messages', convId],
      query.data.filter((m) => !m.id.startsWith('optimistic_')),
    );
  }, [convId, query.data]);

  const sendMutation = useMutation<Message, Error, { body: string; replyToId: string | null; id: string; createdAt: string }, { previous: Message[] | undefined }>({
    mutationFn: ({ body, replyToId, id, createdAt }) =>
      sendMessage(convId, body, replyToId, id, createdAt),
    onMutate: async ({ body, replyToId, id, createdAt }) => {
      await queryClient.cancelQueries({ queryKey: ['messages', convId] });
      const previous = queryClient.getQueryData<Message[]>(['messages', convId]);
      const optimisticMsg: Message = {
        id,
        conversation_id: convId,
        sender_id: me!,
        seq: -1,
        kind: 'text',
        body,
        reply_to_id: replyToId ?? null,
        created_at: createdAt,
        client_created_at: createdAt,
        metadata: {},
      } as unknown as Message;
      queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
        old ? mergeMessage(old, optimisticMsg) : [optimisticMsg],
      );
      return { previous };
    },
    onSuccess: (saved) => {
      // Same id as the bubble already on screen: swap in the server row so the
      // timestamp and seq are real, without a refetch that would drop pages of
      // history the user has scrolled back to.
      queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
        old ? mergeMessage(old, saved) : [saved],
      );
    },
    onError: (_err: Error, _variables: { body: string; replyToId: string | null; id: string; createdAt: string }, context: { previous: Message[] | undefined } | undefined) => {
      if (context?.previous) {
        queryClient.setQueryData<Message[]>(['messages', convId], context.previous);
      }
    },
  });

  const isSending = sendMutation.isPending;
  const [text, setText] = useState('');
  /** Selected media waiting in the composer tray, with per-item upload state. */
  const [queue, setQueue] = useState<QueuedMedia[]>([]);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [gifsOpen, setGifsOpen] = useState(false);
  const [convKind, setConvKind] = useState<'direct' | 'group'>('direct');
  const [otherId, setOtherId] = useState<string | null>(null);
  const [otherSeq, setOtherSeq] = useState<MemberSeq | null>(null);
  const [otherName, setOtherName] = useState(initialName || tr('chats.chatFallback'));
  const [otherHandle, setOtherHandle] = useState<string | null>(null);
  const [otherSeed, setOtherSeed] = useState(initialSeed || 'seed');
  const [otherUrl, setOtherUrl] = useState<string | null>(initialUrl || null);
  const otherOnline = useIsOnline(otherId);

  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [actionsFor, setActionsFor] = useState<Message | null>(null);
  /** Message under the mouse / keyboard focus in a desktop browser. */
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  /** Message whose text is temporarily selectable with native handles. */
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<Map<string, { name: string }>>(
    new Map()
  );
  const [myName, setMyName] = useState<string>('');
  const typingChannelRef = useRef<ReturnType<typeof subscribeToTyping> | null>(
    null
  );
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Message[]>([]);
  const [searching, setSearching] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const galleryItems = useMemo(() => {
    const items: { url: string; kind: string; poster: string | null; duration: number | null }[] = [];
    for (const m of messages) items.push(...messageMediaItems(m));
    return items;
  }, [messages]);

  const galleryBaseById = useMemo(() => {
    const map = new Map<string, number>();
    let offset = 0;
    for (const m of messages) {
      const items = messageMediaItems(m);
      if (items.length) {
        map.set(m.id, offset);
        offset += items.length;
      }
    }
    return map;
  }, [messages]);

  const openGallery = (messageId: string, itemIndex = 0) => {
    const base = galleryBaseById.get(messageId);
    if (base == null) return;
    const next = Math.min(galleryItems.length - 1, base + itemIndex);
    setGalleryIndex(Math.max(0, next));
    setGalleryOpen(true);
  };

  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  /** Whether the newest message is on screen, for deciding to auto-scroll. */
  const atBottomRef = useRef(true);
  // Inverted list: newest first in data, newest at the visual bottom.
  const ordered = useMemo(() => [...messages].reverse(), [messages]);

  const scrollToBottom = () => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setShowScrollToBottom(false);
  };

  const onScroll = (event: any) => {
    // The list is inverted: offset 0 is the newest message at the bottom, and
    // scrolling up increases the offset.
    const y = event.nativeEvent?.contentOffset?.y ?? 0;
    atBottomRef.current = y < 80;
    setShowScrollToBottom(y > 120);
  };

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Web: a <textarea> neither grows with its content nor starts at one line —
  // without `rows` the browser defaults to two, which is why the empty composer
  // looked tall no matter what padding it had. `numberOfLines={1}` on the field
  // sets the starting row; this keeps the height tracking the text after that,
  // capped at the same 110px the native field uses.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = inputRef.current as unknown as HTMLTextAreaElement | null;
    if (!el || typeof el.style === 'undefined') return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 110)}px`;
  }, [text]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCachedUserId(user?.id ?? null);
      setMe(getCachedUserId());
      const { data: conv } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', convId)
        .maybeSingle();
      if (conv?.kind === 'direct') {
        setConvKind('direct');
        const { data: members } = await supabase
          .from('conversation_members')
          .select('user_id')
          .eq('conversation_id', convId)
          .is('left_at', null)
          .neq('user_id', user?.id);
        const peerId = members?.[0]?.user_id as string | undefined;
        if (peerId) {
          setOtherId(peerId);
          const { data: prof } = await supabase
            .from('profiles')
            .select('display_name,handle,avatar_seed,avatar_url')
            .eq('id', peerId)
            .maybeSingle();
          if (prof) {
            setOtherName(prof.display_name);
            setOtherHandle(prof.handle ? `@${prof.handle}` : null);
            setOtherSeed(prof.avatar_seed);
            setOtherUrl(prof.avatar_url);
          }
        }
      } else {
        setConvKind('group');
        if (conv?.title) setOtherName(conv.title);
      }
    })();
  }, [convId]);

  // Read receipts: track the other member's read seq so my own messages can
  // show sent → read. Direct chats only.
  useEffect(() => {
    if (!me || convKind !== 'direct' || !otherId) return;
    let cancelled = false;
    // Markers only ever move forward. A late or out-of-order payload must never
    // take a checkmark away from a message the peer has already read.
    const merge = (next: MemberSeq) =>
      setOtherSeq((prev) =>
        prev && prev.read >= next.read && prev.delivered >= next.delivered
          ? prev
          : {
              read: Math.max(prev?.read ?? 0, next.read),
              delivered: Math.max(prev?.delivered ?? 0, next.delivered),
            }
      );
    getOtherMemberSeq(convId, me)
      .then((s) => {
        if (!cancelled && s) merge(s);
      })
      .catch(() => {});
    const unsub = subscribeToReceipts(convId, ({ userId, read, delivered }) => {
      if (userId === otherId) merge({ read, delivered });
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [convId, me, otherId, convKind]);

  useEffect(() => {
    if (messages.length) {
      const last = messages[messages.length - 1];
      markRead(convId, last.seq)
        .then(() => {
          // Clear the row's badge in the cached list before it remounts, so
          // coming back from a thread never shows a stale unread highlight.
          queryClient.setQueryData<Conversation[]>(['conversations', me], (old) =>
            old?.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)),
          );
        })
        .catch(() => {});
    }
  }, [messages, convId, me, queryClient]);

  useEffect(() => {
    const unsub = subscribeToMessages(convId, {
      onInsert: (m) => {
        queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
          old ? mergeMessage(old, m) : [m],
        );
        markRead(convId, m.seq).catch(() => {});
        // Reading history should not be yanked back to the newest message by
        // someone else's reply; only follow the conversation when the user is
        // already at the bottom (or the message is their own).
        if (atBottomRef.current || m.sender_id === me) {
          setTimeout(() => listRef.current?.scrollToOffset({ offset: 0, animated: true }), 50);
        }
      },
      onUpdate: (m) => {
        // Unsend arrives as an UPDATE with `deleted_at` set. Drop the row for
        // everyone; the same happens to edits once those ship.
        if (m.deleted_at) {
          queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
            old ? old.filter((x) => x.id !== m.id) : old,
          );
          queryClient.setQueryData<Record<string, ReactionSummary[]>>(['reactions', convId], (old) => {
            if (!old?.[m.id]) return old;
            const next = { ...old };
            delete next[m.id];
            return next;
          });
        } else {
          queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
            old ? mergeMessage(old, m) : [m],
          );
        }
      },
      onDelete: (id) => {
        queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
          old ? old.filter((x) => x.id !== id) : old,
        );
      },
    });
    return () => unsub();
  }, [convId, queryClient, me]);

  // Typing indicator -----------------------------------------------------
  useEffect(() => {
    if (!convId || !me) return;
    let channel: ReturnType<typeof subscribeToTyping> | null = null;
    let cancelled = false;

    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      setMyName(user?.user_metadata?.full_name ?? user?.email ?? me);
      channel = subscribeToTyping(convId, (users) => {
        // Drop our own broadcasts; we never show "you are typing".
        const filtered = new Map(users);
        if (user?.id) filtered.delete(user.id);
        setTypingUsers(filtered);
      });
      typingChannelRef.current = channel;
    })();

    return () => {
      cancelled = true;
      typingChannelRef.current = null;
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      channel?.unsubscribe();
      setTypingUsers(new Map());
    };
  }, [convId, me]);

  // Debounced typing broadcasts: typing while there is text, cleared after a
  // short pause or when the field is emptied.
  useEffect(() => {
    if (!typingChannelRef.current) return;
    if (text.trim() && !isSending && !uploadingBatch) {
      void typingChannelRef.current.send(true, myName);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        void typingChannelRef.current?.send(false, myName);
        typingTimerRef.current = null;
      }, 2500);
    } else {
      void typingChannelRef.current.send(false, myName);
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }
  }, [text, isSending, uploadingBatch, myName]);

  /** Search is a panel, not a screen: back closes it before it leaves the chat. */
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  // Android hardware back is an "undo": it closes the topmost layer, then the
  // conversation. It always consumes the press — falling through to Android
  // would finish the activity and drop the user on the launcher.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (searchOpen) {
        closeSearch();
        return true;
      }
      if (replyTo) {
        setReplyTo(null);
        return true;
      }
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [closeSearch, onClose, replyTo, searchOpen]);

  /** Refetch reactions for one message and fold them into the cached map. */
  const refreshReactionsFor = useCallback(async (messageId: string) => {
    try {
      const fresh = await listReactions(convId, [messageId]);
      queryClient.setQueryData<Record<string, ReactionSummary[]>>(['reactions', convId], (prev) => {
        const next = { ...(prev ?? {}) };
        if (fresh[messageId]?.length) next[messageId] = fresh[messageId];
        else delete next[messageId];
        return next;
      });
    } catch {
      // Keep whatever is on screen; the next event or open will reconcile.
    }
  }, [convId, queryClient]);

  useEffect(() => {
    const unsub = subscribeToReactions(convId, (messageId) => {
      if (messageId) {
        void refreshReactionsFor(messageId);
      } else {
        void queryClient.invalidateQueries({ queryKey: ['reactions', convId] });
      }
    });
    return () => unsub();
  }, [convId, queryClient, refreshReactionsFor]);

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

  /** Pull one page of older messages when the user scrolls up near the top. */
  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasOlder) return;
    const current = queryClient.getQueryData<Message[]>(['messages', convId]) ?? [];
    const oldest = current.find((m) => m.seq > 0);
    if (!oldest) return;
    setLoadingOlder(true);
    try {
      const page = await listMessages(convId, 50, oldest.seq);
      if (page.length < 50) setHasOlder(false);
      if (page.length) {
        queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) => {
          if (!old) return page;
          const known = new Set(old.map((m) => m.id));
          return [...page.filter((m) => !known.has(m.id)), ...old];
        });
      }
    } catch {
      // Keep `hasOlder` as-is so the next scroll retries.
    } finally {
      setLoadingOlder(false);
    }
  }, [convId, hasOlder, loadingOlder, queryClient]);

  async function handleSend() {
    const body = text.trim();
    if ((!body && !queue.length) || isSending || uploadingBatch) return;

    if (!queue.length) {
      setText('');
      setReplyTo(null);
      const id = Crypto.randomUUID();
      const createdAt = new Date().toISOString();
      try {
        await sendMutation.mutateAsync({ body, replyToId: replyTo?.id ?? null, id, createdAt });
      } catch (e) {
        console.warn('[CHAT] sendMessage failed:', e);
        setText(body);
      }
      return;
    }

    // Text typed alongside media travels as the media caption in the same
    // message; if the upload fails the text stays in the composer untouched.
    const ok = await uploadBatchAndSend(body);
    if (ok) {
      setText((current) => (current === text ? '' : current));
    }
  }

  function appendMessage(m: Message) {
    queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
      old ? mergeMessage(old, m) : [m],
    );
    setTimeout(() => listRef.current?.scrollToOffset({ offset: 0, animated: true }), 50);
  }

  async function handlePick(type: 'image' | 'video' | 'mixed') {
    if (isSending || uploadingBatch) return;
    setAttachOpen(false);
    const remaining = MAX_BATCH_MEDIA - queue.length;
    if (remaining <= 0) return;
    try {
      const picked = await pickMediaBatch(type === 'mixed' ? undefined : type, remaining);
      if (!picked.length) return;
      setQueue((prev) => [
        ...prev,
        ...picked.slice(0, Math.max(0, MAX_BATCH_MEDIA - prev.length)).map((media) => ({
          ...media,
          key: Crypto.randomUUID(),
          status: 'ready' as const,
          progress: null,
        })),
      ]);
    } catch (e: any) {
      Alert.alert(tr('chats.uploadFailed'), e?.message ?? tr('common.tryAgain'));
    }
  }

  function removeQueued(key: string) {
    if (uploadingBatch) return;
    setQueue((prev) => prev.filter((item) => item.key !== key));
  }

  function cancelUpload() {
    uploadAbortRef.current?.abort();
  }

  /**
   * Upload every queued item (at most two at a time), then insert one media
   * message or one album. Items that already uploaded are reused on retry, so
   * pressing Send again after a network hiccup never duplicates a Cloudinary
   * asset.
   */
  async function uploadBatchAndSend(caption = ''): Promise<boolean> {
    if (!queue.length) return true;
    const batch = queue;
    const ctrl = new AbortController();
    uploadAbortRef.current = ctrl;
    setUploadingBatch(true);
    const uploadedByKey = new Map<string, UploadedMedia>();
    for (const item of batch) if (item.uploaded) uploadedByKey.set(item.key, item.uploaded);

    const setItem = (key: string, patch: Partial<QueuedMedia>) => {
      setQueue((prev) => prev.map((x) => (x.key === key ? { ...x, ...patch } : x)));
    };

    let hadError = false;
    let cursor = 0;
    async function worker() {
      while (true) {
        if (ctrl.signal.aborted) return;
        const index = cursor++;
        if (index >= batch.length) return;
        const item = batch[index];
        if (item.uploaded) continue;
        try {
          setItem(item.key, { status: 'preparing', progress: null, error: undefined });
          const uploaded = await uploadMedia(item, {
            signal: ctrl.signal,
            onStage: (stage) => setItem(item.key, {
              status: stage === 'preparing' ? 'preparing' : 'uploading',
              progress: stage === 'preparing' ? null : 0,
            }),
            onProgress: (percent) => setItem(item.key, { status: 'uploading', progress: percent }),
          });
          if (ctrl.signal.aborted) return;
          uploadedByKey.set(item.key, uploaded);
          setItem(item.key, { status: 'done', progress: 100, uploaded, error: undefined });
        } catch (e: any) {
          if (e?.message === 'aborted' || ctrl.signal.aborted) {
            setItem(item.key, { status: 'ready', progress: null });
            return;
          }
          hadError = true;
          setItem(item.key, {
            status: 'error',
            progress: null,
            error: e?.message ?? tr('common.tryAgain'),
          });
        }
      }
    }

    await Promise.all([worker(), worker()]);
    uploadAbortRef.current = null;

    if (ctrl.signal.aborted) {
      setUploadingBatch(false);
      return false;
    }
    if (hadError || batch.some((item) => !uploadedByKey.has(item.key))) {
      setUploadingBatch(false);
      Alert.alert(tr('chats.uploadFailed'), tr('common.tryAgain'));
      return false;
    }

    try {
      const ordered = batch.map((item) => uploadedByKey.get(item.key)!);
      const sent = await sendMediaMessage(convId, ordered, {
        body: caption || null,
        replyToId: replyTo?.id ?? null,
      });
      appendMessage(sent);
      setQueue([]);
      if (replyTo) setReplyTo(null);
      return true;
    } catch (e: any) {
      Alert.alert(tr('chats.uploadFailed'), e?.message ?? tr('common.tryAgain'));
      return false;
    } finally {
      setUploadingBatch(false);
    }
  }

  async function handleGif(gif: GifResult) {
    if (isSending || uploadingBatch) return;
    setGifsOpen(false);
    try {
      appendMessage(await sendGifMessage(convId, gif));
    } catch (e: any) {
      Alert.alert(tr('chats.couldNotSendGif'), e?.message ?? tr('common.tryAgain'));
    }
  }

  function previewFor(m: Message): string {
    return messagePreview(m, tr);
  }

  function senderLabel(m: Message): string {
    return m.sender_id === me ? tr('chats.you') : otherName;
  }

  async function handleReact(m: Message, emoji: string) {
    setActionsFor(null);
    rememberReaction(emoji);
    const hadMine = reactions[m.id]?.some((r) => r.emoji === emoji && r.mine) ?? false;
    queryClient.setQueryData<Record<string, ReactionSummary[]>>(['reactions', convId], (prev) => {
      const current = prev ?? {};
      const byEmoji = new Map((current[m.id] ?? []).map((r) => [r.emoji, { ...r }]));

      // One reaction per person: choosing a new emoji takes the old one back
      // before the new one is counted, so the counts never briefly show two.
      for (const [key, entry] of byEmoji) {
        if (!entry.mine) continue;
        entry.count = Math.max(0, entry.count - 1);
        entry.mine = false;
        if (entry.count === 0) byEmoji.delete(key);
      }

      if (!hadMine) {
        const entry = byEmoji.get(emoji) ?? { emoji, count: 0, mine: false };
        entry.count += 1;
        entry.mine = true;
        byEmoji.set(emoji, entry);
      }

      return { ...current, [m.id]: Array.from(byEmoji.values()) };
    });
    try {
      await toggleReaction(m.id, emoji);
      await refreshReactionsFor(m.id);
    } catch {
      await refreshReactionsFor(m.id);
      Alert.alert(tr('chats.couldNotSaveReaction'), tr('common.tryAgain'));
    }
  }

  function handleReply(m: Message) {
    setActionsFor(null);
    setReplyTo(m);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  /** Copy the message text, with a success tap so the sheet gives feedback. */
  async function handleCopy(m: Message) {
    const body = m.body?.trim();
    setActionsFor(null);
    if (!body) return;
    try {
      await Clipboard.setStringAsync(body);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      Alert.alert(tr('shared.copy'), tr('common.tryAgain'));
    }
  }

  /** Unsend: soft-delete for everyone, then drop the bubble immediately. */
  function handleUnsend(m: Message) {
    setActionsFor(null);
    if (replyTo?.id === m.id) setReplyTo(null);
    Alert.alert(tr('chats.unsendConfirmTitle'), tr('chats.unsendConfirmBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      {
        text: tr('shared.unsend'),
        style: 'destructive',
        onPress: () => {
          queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
            old ? old.filter((x) => x.id !== m.id) : old,
          );
          deleteMessage(m.id)
            .then(() => {
              void queryClient.invalidateQueries({ queryKey: ['conversations', me] });
            })
            .catch(() => {
              queryClient.setQueryData<Message[]>(['messages', convId], (old: Message[] | undefined) =>
                old ? mergeMessage(old, m) : [m],
              );
              Alert.alert(tr('chats.unsendFailed'), tr('common.tryAgain'));
            });
        },
      },
    ]);
  }

  /** Tapping a quoted chip jumps to the original, fetching it if it scrolled out. */
  async function jumpToOriginal(id: string) {
    const loaded = messages.find((x) => x.id === id);
    if (loaded) {
      jumpToMessage(loaded);
      return;
    }
    try {
      const fetched = await getMessage(id);
      if (fetched) jumpToMessage(fetched);
      else Alert.alert(tr('chats.originalMessageUnavailable'));
    } catch {
      Alert.alert(tr('chats.originalMessageUnavailable'));
    }
  }

  async function handleTranslate(m: Message) {
    if (!m.body?.trim()) return;
    setActionsFor(null);
    setTranslatingId(m.id);
    try {
      const translated = await translateMessage(m.body, language);
      setTranslations((prev) => ({ ...prev, [m.id]: translated }));
    } catch (e: any) {
      Alert.alert(tr('chats.translationFailed'), e?.message ?? tr('common.tryAgain'));
    } finally {
      setTranslatingId(null);
    }
  }

  function jumpToMessage(m: Message) {
    closeSearch();
    const combined = messages.some((x) => x.id === m.id)
      ? messages
      : [...messages, m].sort((a, b) => a.seq - b.seq);
    const chronologicalIndex = combined.findIndex((x) => x.id === m.id);
    // Inverted list: data is newest-first.
    const index = Math.max(0, combined.length - 1 - chronologicalIndex);
    queryClient.setQueryData<Message[]>(['messages', convId], combined);
    setHighlightId(m.id);
    setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
      } catch {
        listRef.current?.scrollToOffset({ offset: 0, animated: true });
      }
    }, 60);
    setTimeout(() => setHighlightId(null), 2000);
  }

  // Read receipts (direct chats only): one tick once the server has the
  // message, two once the other person has actually read it. A message still
  // waiting to be sent shows no tick at all, so the row never walks
  // two → one → two while it settles.
  const receiptFor = (m: Message): 'pending' | 'sent' | 'read' => {
    if (!m.seq || m.seq <= 0) return 'pending';
    if (otherSeq && m.seq <= otherSeq.read) return 'read';
    return 'sent';
  };
  const showTicks = convKind === 'direct';
  const renderTicks = (m: Message, mode: 'bubble' | 'plain') => {
    const state = receiptFor(m);
    if (state === 'pending') return null;
    const label = state === 'read' ? tr('chats.receiptRead') : tr('chats.receiptSent');
    if (mode === 'bubble') {
      return (
        <View accessibilityLabel={label} style={{ opacity: state === 'sent' ? 0.78 : 1 }}>
          <Icon name={state === 'sent' ? 'tick' : 'ticks'} size={13} color={t.colors.onAccent} strokeWidth={2} />
        </View>
      );
    }
    return (
      <View accessibilityLabel={label} style={{ opacity: state === 'read' ? 1 : 0.8 }}>
        <Icon
          name={state === 'sent' ? 'tick' : 'ticks'}
          size={13}
          strokeWidth={2}
          color={state === 'read' ? t.colors.info : t.colors.textSecondary}
        />
      </View>
    );
  };

  function renderMessage(m: Message, index: number, data: Message[]) {
    const isMine = m.sender_id === me;
    const hasMedia = messageMediaItems(m).length > 0;
    const quoted = m.reply_to_id ? messages.find((x) => x.id === m.reply_to_id) : null;
    const translated = translations[m.id];
    const reactionList = reactions[m.id] ?? [];
    const highlighted = highlightId === m.id;

    // Visual order is inverted: data[index + 1] is older, data[index - 1] is newer.
    const older = data[index + 1];
    const newer = data[index - 1];
    const groupedWithOlder = older ? withinGroup(older, m) : false;
    const groupedWithNewer = newer ? withinGroup(m, newer) : false;
    const showAvatar = !isMine && !groupedWithOlder;
    const isLastInGroup = !groupedWithNewer;

    const bubbleBg = hasMedia ? 'transparent' : (isMine ? t.colors.accentStrong : t.colors.surface);
    const bodyColor = isMine ? t.colors.onAccent : t.colors.text;

    const showHoverActions = Platform.OS === 'web' && hoveredId === m.id;
    const selecting = selectingId === m.id;
    const previewHref = firstUrl(m.body);

    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: isMine ? 'flex-end' : 'flex-start',
          marginTop: groupedWithOlder ? 2 : 10,
          paddingHorizontal: 12,
        }}
      >
        {!isMine ? (
          showAvatar ? (
            <Avatar seed={otherSeed} url={otherUrl} name={otherName} size={28} />
          ) : (
            <View style={{ width: 28 }} />
          )
        ) : null}
        <View style={{ maxWidth: '78%', marginLeft: isMine ? 0 : 8 }}>
          {/* Swiping right replies on touch devices. On desktop a hover/focus
              toolbar floats into the gutter beside the bubble instead. */}
          <SwipeToReply onReply={() => handleReply(m)} disabled={selecting}>
          <HoverRegion
            onChange={(active) => setHoveredId((cur) => (active ? m.id : cur === m.id ? null : cur))}
            style={{ position: 'relative' }}
          >
          {showHoverActions ? (
            <View
              style={{
                position: 'absolute',
                top: 2,
                ...(isMine ? { right: '100%', marginRight: 8 } : { left: '100%', marginLeft: 8 }),
                flexDirection: 'row',
                gap: 4,
                zIndex: 5,
              }}
            >
              <QuickAction icon="reply" label={tr('shared.reply')} onPress={() => handleReply(m)} />
              <QuickAction icon="heart" label={tr('shared.react')} onPress={() => void handleReact(m, '❤️')} />
              <QuickAction icon="more" label={tr('chats.messageActionsA11y')} onPress={() => setActionsFor(m)} />
            </View>
          ) : null}
          <Pressable
            onLongPress={selecting ? undefined : () => setActionsFor(m)}
            accessibilityLabel={tr('chats.messageActionsA11y')}
            style={{
              ...(selecting && Platform.OS === 'web' ? ({ userSelect: 'text' } as object) : null),
              borderRadius: t.radius.xl,
              borderBottomRightRadius: isMine && isLastInGroup ? 6 : t.radius.xl,
              borderBottomLeftRadius: !isMine && isLastInGroup ? 6 : t.radius.xl,
              backgroundColor: bubbleBg,
              borderWidth: !hasMedia && !isMine ? StyleSheet.hairlineWidth : 0,
              borderColor: t.colors.hairline,
              overflow: 'hidden',
              ...(highlighted ? { borderWidth: 2, borderColor: t.colors.accent } : null),
            }}
          >
            {quoted ? (
              <Pressable
                onPress={() => void jumpToOriginal(quoted.id)}
                onLongPress={() => setActionsFor(m)}
                accessibilityRole="button"
                accessibilityLabel={tr('chats.jumpToOriginalA11y')}
                style={{
                  // A tinted chip, not a one-sided bar — the sender label
                  // carries the attribution, the tint carries the grouping.
                  backgroundColor: isMine ? 'rgba(255,255,255,0.12)' : t.colors.surfaceSunk,
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                  marginHorizontal: hasMedia ? 8 : 6,
                  marginTop: hasMedia ? 8 : 6,
                  marginBottom: 2,
                  opacity: 0.9,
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
              </Pressable>
            ) : null}

            {hasMedia ? (
              <>
                <MediaBubble
                  message={m}
                  onMediaPress={(itemIndex = 0) => openGallery(m.id, itemIndex)}
                  onLongPress={() => setActionsFor(m)}
                />
                {m.body?.trim() ? (
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingTop: 6,
                      // Reactions straddle the bubble's bottom edge, so the
                      // caption needs room to clear the pill.
                      paddingBottom: reactionList.length ? 20 : 6,
                      maxWidth: 260,
                    }}
                  >
                    <LinkifiedText
                      text={m.body ?? ''}
                      variant="body"
                      color={t.colors.text}
                      selectable={selecting}
                    />
                    {previewHref ? <LinkPreviewCard href={previewHref} /> : null}
                  </View>
                ) : null}
              </>
            ) : (
              <View
                style={{
                  paddingHorizontal: 12,
                  paddingTop: 8,
                  // Extra bottom padding so the timestamp clears the reaction
                  // pills straddling the bubble's bottom edge.
                  paddingBottom: reactionList.length ? 20 : 6,
                }}
              >
                <LinkifiedText
                  text={m.body ?? ''}
                  variant="body"
                  color={bodyColor}
                  selectable={selecting}
                />
                {previewHref ? <LinkPreviewCard href={previewHref} /> : null}
                {translated ? (
                  <View
                    style={{
                      marginTop: 8,
                      paddingTop: 8,
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: isMine ? 'rgba(255,255,255,0.40)' : t.colors.hairline,
                    }}
                  >
                    <Text
                      variant="micro"
                      color={isMine ? t.colors.onAccent : t.colors.textTertiary}
                      mono
                      style={{ opacity: 0.85 }}
                    >
                      {tr('chats.translated')}
                    </Text>
                    <LinkifiedText
                      text={translated}
                      variant="body"
                      color={bodyColor}
                      selectable={selecting}
                      style={{ marginTop: 2 }}
                    />
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 3 }}>
                  <Text
                    variant="micro"
                    color={isMine ? t.colors.onAccent : t.colors.textTertiary}
                    style={{ textAlign: 'right', opacity: 0.88 }}
                    mono
                  >
                    {translatingId === m.id ? tr('chats.translating') : formatClock(m.created_at, language)}
                  </Text>
                  {isMine && showTicks ? renderTicks(m, 'bubble') : null}
                </View>
              </View>
            )}
          </Pressable>

          {reactionList.length ? (
            // Reactions straddle the bubble's bottom edge rather than floating
            // below it: the row is pulled up by half a pill so the pills sit
            // half on the bubble and half off, inset 8 from the outer corner.
            // The bubble's extra bottom padding keeps its content clear.
            <View
              pointerEvents="box-none"
              style={{
                marginTop: -13,
                alignSelf: 'stretch',
                alignItems: isMine ? 'flex-end' : 'flex-start',
                paddingHorizontal: 8,
                zIndex: 2,
              }}
            >
              <View
                pointerEvents="box-none"
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: isMine ? 'flex-end' : 'flex-start',
                  gap: 4,
                }}
              >
                {reactionList.map((r) => (
                  <Pressable
                    key={r.emoji}
                    onPress={() => handleReact(m, r.emoji)}
                    accessibilityLabel={tr('chats.toggleReactionA11y', { emoji: r.emoji })}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 3,
                      minHeight: 26,
                      paddingHorizontal: 8,
                      borderRadius: 999,
                      backgroundColor: r.mine ? t.colors.accentTint : t.colors.surface,
                      // A 2px page-background ring so the pill reads as attached
                      // to the bubble where it overlaps, never as a floating chip.
                      borderWidth: 2,
                      borderColor: t.colors.bg,
                    }}
                  >
                    <Text variant="caption">{r.emoji}</Text>
                    <Text variant="micro" color={t.colors.textSecondary} mono>{r.count}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {hasMedia ? (
            <View
              style={{
                // With reactions the pills own the space just under the media,
                // so the timestamp sits below them instead of under a pill.
                marginTop: reactionList.length ? 8 : 4,
                paddingHorizontal: 4,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: isMine ? 'flex-end' : 'flex-start',
                gap: 4,
              }}
            >
              <Text
                variant="micro"
                color={t.colors.textTertiary}
                style={{ textAlign: isMine ? 'right' : 'left' }}
                mono
              >
                {translatingId === m.id ? tr('chats.translating') : formatClock(m.created_at, language)}
              </Text>
              {isMine && showTicks ? renderTicks(m, 'plain') : null}
            </View>
          ) : null}
          </HoverRegion>
          </SwipeToReply>
        </View>
      </View>
    );
  }

  // Desktop: Escape backs out of whatever is on top — an open sheet, the search
  // panel, then the thread itself. A phone has the hardware back button instead,
  // which is why this listener only exists in a browser.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      if (selectingId) return setSelectingId(null);
      if (actionsFor) return setActionsFor(null);
      if (attachOpen) return setAttachOpen(false);
      if (gifsOpen) return setGifsOpen(false);
      if (searchOpen) return setSearchOpen(false);
      onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, actionsFor, attachOpen, gifsOpen, searchOpen, selectingId]);

  const canSend = (!!text.trim() || queue.length > 0) && !isSending && !uploadingBatch;

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: t.colors.hairline,
        }}
      >
        <IconButton
          icon="arrowLeft"
          label={tr('chats.backToChatsA11y')}
          size={22}
          onPress={onClose}
        />
        <Avatar
          seed={otherSeed}
          url={otherUrl}
          name={otherName}
          size={38}
          presence={convKind === 'direct' && otherOnline ? 'online' : null}
          ringColor={t.colors.bg}
        />
        <View style={{ flex: 1, marginLeft: 6 }}>
          <Text variant="title" numberOfLines={1}>{otherName}</Text>
          <Text variant="micro" color={t.colors.textTertiary} mono numberOfLines={1}>
            {convKind === 'direct' && otherOnline ? tr('presence.online') : otherHandle ?? tr('chats.directMessage')}
          </Text>
        </View>
        <IconButton
          icon="search"
          label={tr('chats.searchMessagesA11y')}
          active={searchOpen}
          onPress={() => setSearchOpen((v) => !v)}
        />
      </View>

      {searchOpen ? (
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: t.colors.hairline,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 10,
              paddingVertical: 10,
            }}
          >
            <IconButton
              icon="arrowLeft"
              label={tr('chats.closeMessageSearchA11y')}
              size={20}
              onPress={closeSearch}
            />
            <View style={{ flex: 1 }}>
              <Field
                icon="search"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={tr('chats.searchInConversationPlaceholder')}
                autoFocus
                returnKeyType="search"
                trailing={
                  searchQuery ? (
                    <Pressable
                      onPress={() => setSearchQuery('')}
                      accessibilityLabel={tr('chats.clearSearchA11y')}
                      style={{ padding: 6 }}
                    >
                      <Icon name="close" size={16} color={t.colors.textTertiary} />
                    </Pressable>
                  ) : null
                }
              />
            </View>
          </View>

          {searchQuery.trim() ? (
            <View style={{ paddingBottom: 10 }}>
              {searching ? (
                <View style={{ paddingHorizontal: 12, gap: 8 }}>
                  <SkeletonPulse width={'100%'} height={54} radius={8} />
                  <SkeletonPulse width={'100%'} height={54} radius={8} />
                </View>
              ) : searchResults.length === 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                  }}
                >
                  <Icon name="search" size={18} color={t.colors.textTertiary} />
                  <View style={{ flex: 1 }}>
                    <Text variant="caption" color={t.colors.textSecondary}>
                      {tr('chats.noMatchingMessages')}
                    </Text>
                    <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1}>
                      “{searchQuery.trim()}”
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  <Text
                    variant="micro"
                    color={t.colors.textTertiary}
                    mono
                    style={{ paddingHorizontal: 16, paddingBottom: 6 }}
                  >
                    {tr('chats.messageResultsCount', { count: searchResults.length })}
                  </Text>
                  <ScrollView
                    style={{ maxHeight: 260 }}
                    contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 4, gap: 6 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {searchResults.map((result) => (
                      <Pressable
                        key={result.id}
                        onPress={() => jumpToMessage(result)}
                        haptic="light"
                        accessibilityRole="button"
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 10,
                          paddingHorizontal: 12,
                          paddingVertical: 10,
                          borderRadius: 8,
                          backgroundColor: t.colors.surfaceSunk,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            variant="micro"
                            color={t.colors.textSecondary}
                            mono
                            numberOfLines={1}
                          >
                            {senderLabel(result)}
                          </Text>
                          <Text
                            variant="caption"
                            color={t.colors.text}
                            numberOfLines={2}
                            style={{ marginTop: 2 }}
                          >
                            {previewFor(result)}
                          </Text>
                        </View>
                        <Text variant="micro" color={t.colors.textTertiary} mono>
                          {formatListTime(result.created_at, language) ?? ''}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              )}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        {loading ? (
          <SkeletonList count={6} />
        ) : messages.length === 0 ? (
          <EmptyState title={tr('chats.sayHello')} caption={tr('chats.startConversation')} />
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={listRef}
              data={ordered}
              inverted
              keyExtractor={(m) => m.id}
              renderItem={({ item, index }) => renderMessage(item, index, ordered)}
              contentContainerStyle={{ paddingTop: 12, paddingBottom: 8 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              initialNumToRender={30}
              onScroll={onScroll}
              onEndReached={() => void loadOlder()}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                loadingOlder ? (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color={t.colors.textTertiary} />
                  </View>
                ) : undefined
              }
              onScrollToIndexFailed={(info) => {
                listRef.current?.scrollToOffset({
                  offset: info.averageItemLength * info.index,
                  animated: true,
                });
                setTimeout(() => {
                  listRef.current?.scrollToIndex({
                    index: info.index,
                    animated: true,
                    viewPosition: 0.5,
                  });
                }, 250);
              }}
            />
            {showScrollToBottom ? (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 14,
                  alignItems: 'center',
                }}
              >
                <Pressable
                  onPress={scrollToBottom}
                  accessibilityRole="button"
                  accessibilityLabel={tr('chats.scrollToBottomA11y')}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: t.colors.text,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: '#000000',
                    shadowOpacity: t.mode === 'dark' ? 0.5 : 0.2,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: 5,
                  }}
                >
                  <Icon name="arrowDown" size={20} color={t.colors.bg} />
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      </View>

      {typingUsers.size > 0 ? (
        <View style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
          <Text variant="micro" color={t.colors.accent} mono>
            {typingUsers.size === 1
              ? tr('chats.typing', { name: [...typingUsers.values()][0].name })
              : tr('chats.typingMultiple', {
                  count: typingUsers.size,
                })}
          </Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <View
          style={{
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: t.colors.hairline,
            backgroundColor: t.colors.bg,
            paddingHorizontal: 12,
            paddingTop: 8,
            // With the keyboard up the system inset is already covered, so the
            // composer only needs a small breathing gap above it.
            paddingBottom: keyboardOpen ? 8 : Math.max(insets.bottom, 8),
          }}
        >
          {selectingId ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 10,
                paddingVertical: 7,
                marginBottom: 8,
                borderRadius: 10,
                backgroundColor: t.colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: t.colors.hairline,
              }}
            >
              <Text variant="micro" color={t.colors.textSecondary} style={{ flex: 1 }}>
                {tr('chats.selectTextHint')}
              </Text>
              <Pressable onPress={() => setSelectingId(null)} accessibilityRole="button" style={{ paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text variant="caption" color={t.colors.accent}>{tr('shared.done')}</Text>
              </Pressable>
            </View>
          ) : null}

          {replyTo ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: t.colors.surfaceSunk,
              }}
            >
              <Pressable
                onPress={() => void jumpToOriginal(replyTo.id)}
                accessibilityRole="button"
                accessibilityLabel={tr('chats.jumpToOriginalA11y')}
                style={{ flex: 1 }}
              >
                <Text variant="micro" color={t.colors.textSecondary} mono>
                  {tr('chats.replyingTo', { sender: senderLabel(replyTo) })}
                </Text>
                <Text variant="caption" color={t.colors.text} numberOfLines={1}>{previewFor(replyTo)}</Text>
              </Pressable>
              <IconButton icon="close" label={tr('chats.cancelReplyA11y')} size={18} onPress={() => setReplyTo(null)} />
            </View>
          ) : null}

          {queue.length ? (
            <View style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, paddingHorizontal: 2 }}>
                <Text variant="micro" color={t.colors.textTertiary} mono>
                  {uploadingBatch ? tr('chats.uploading') : `${queue.length} / ${MAX_BATCH_MEDIA}`}
                </Text>
                {uploadingBatch ? (
                  <Pressable onPress={cancelUpload} accessibilityRole="button" accessibilityLabel={tr('common.cancel')} style={{ paddingVertical: 2, paddingHorizontal: 6 }}>
                    <Text variant="micro" color={t.colors.accent}>{tr('common.cancel')}</Text>
                  </Pressable>
                ) : null}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 8, paddingHorizontal: 1 }}
              >
                {queue.map((item) => {
                  const busy = item.status === 'preparing' || item.status === 'uploading';
                  return (
                    <View
                      key={item.key}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 10,
                        overflow: 'hidden',
                        backgroundColor: t.colors.surfaceSunk,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: item.status === 'error' ? t.colors.accent : t.colors.hairline,
                      }}
                    >
                      <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                      {item.type === 'video' && !busy && item.status !== 'error' ? (
                        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(19,16,13,0.18)' }]}>
                          <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(19,16,13,0.62)' }}>
                            <Icon name="play" size={14} color="#FFFFFF" />
                          </View>
                        </View>
                      ) : null}
                      {busy || item.status === 'error' ? (
                        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(19,16,13,0.52)' }]}>
                          <UploadRing status={item.status} progress={item.progress} size={38} />
                        </View>
                      ) : null}
                      {item.status === 'done' ? (
                        <View pointerEvents="none" style={{ position: 'absolute', right: 4, bottom: 4 }}>
                          <UploadRing status="done" progress={100} />
                        </View>
                      ) : null}
                      {!uploadingBatch && item.status !== 'preparing' && item.status !== 'uploading' ? (
                        <Pressable
                          onPress={() => removeQueued(item.key)}
                          accessibilityRole="button"
                          accessibilityLabel={tr('chats.removeMediaA11y')}
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 3,
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: 'rgba(19,16,13,0.72)',
                          }}
                        >
                          <Icon name="close" size={12} color="#FFFFFF" />
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })}
                {!uploadingBatch && queue.length < MAX_BATCH_MEDIA ? (
                  <Pressable
                    onPress={() => setAttachOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={tr('chats.addMoreMediaA11y')}
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: t.colors.surfaceSunk,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: t.colors.hairline,
                    }}
                  >
                    <Icon name="plus" size={20} color={t.colors.textSecondary} />
                  </Pressable>
                ) : null}
              </ScrollView>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Pressable
              onPress={() => setAttachOpen(true)}
              disabled={uploadingBatch || queue.length >= MAX_BATCH_MEDIA}
              accessibilityRole="button"
              accessibilityLabel={tr('chats.attachA11y')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: t.colors.surfaceSunk,
                opacity: uploadingBatch || queue.length >= MAX_BATCH_MEDIA ? 0.45 : 1,
              }}
            >
              <Icon name="plus" size={22} color={t.colors.textSecondary} />
            </Pressable>

            <View
              style={{
                flex: 1,
                minHeight: 44,
                maxHeight: 132,
                borderRadius: 22,
                backgroundColor: t.colors.surfaceSunk,
                flexDirection: 'row',
                alignItems: 'center',
                paddingLeft: 16,
                paddingRight: 8,
                paddingTop: 11,
                paddingBottom: 11,
              }}
            >
              <TextInput
                ref={inputRef}
                value={text}
                onChangeText={setText}
                placeholder={tr('chats.messagePlaceholder')}
                placeholderTextColor={t.colors.textTertiary}
                multiline
                // One row to start with on every platform. On the web this is
                // the equivalent of `rows="1"`; without it a textarea begins
                // two lines tall.
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                onKeyPress={(e) => {
                  // Desktop composer: Enter sends. Shift+Enter breaks the line
                  // (the browser does that itself) and Option/Alt+Enter breaks
                  // it too, for the people who reach for the macOS habit — the
                  // browser does nothing for that one, so it is inserted here.
                  if (Platform.OS !== 'web') return;
                  const key = e.nativeEvent as unknown as { key?: string; shiftKey?: boolean; altKey?: boolean };
                  if (key.key !== 'Enter') return;
                  if (key.shiftKey) return;
                  if (key.altKey) {
                    (e as unknown as { preventDefault?: () => void }).preventDefault?.();
                    // Prefer the browser's own editing command: it inserts at the
                    // caret and fires a real change, so the controlled field and
                    // its undo history both stay intact.
                    const inserted = document.execCommand?.('insertLineBreak') ?? false;
                    if (!inserted) {
                      const el = inputRef.current as unknown as HTMLTextAreaElement | null;
                      if (el && typeof el.selectionStart === 'number') {
                        el.setRangeText('\n', el.selectionStart, el.selectionEnd, 'end');
                        setText(el.value);
                      } else {
                        setText((current) => `${current}\n`);
                      }
                    }
                    return;
                  }
                  (e as unknown as { preventDefault?: () => void }).preventDefault?.();
                  void handleSend();
                }}
                style={{
                  flex: 1,
                  // The pill owns the vertical padding, so the field is exactly
                  // one line tall when empty and grows only as text wraps.
                  minHeight: 22,
                  maxHeight: 110,
                  paddingTop: 0,
                  paddingBottom: 0,
                  paddingRight: 6,
                  textAlignVertical: 'center',
                  includeFontPadding: false,
                  color: t.colors.text,
                  fontSize: 15,
                  lineHeight: 22,
                  fontFamily: familyFor('regular', hasHangul(text)),
                }}
              />
            </View>

            {text.trim() ? (
              <Pressable
                onPress={handleSend}
                disabled={!canSend}
                accessibilityRole="button"
                accessibilityLabel={tr('chats.sendA11y')}
                accessibilityState={{ disabled: !canSend }}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: canSend ? t.colors.accentStrong : t.colors.surfaceSunk,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color={t.colors.onAccent} />
                ) : (
                  <Icon
                    name="send"
                    size={20}
                    color={canSend ? t.colors.onAccent : t.colors.textTertiary}
                    strokeWidth={2}
                  />
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={() => { setAttachOpen(false); setGifsOpen(true); }}
                accessibilityRole="button"
                accessibilityLabel={tr('chats.sendGifA11y')}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: t.colors.surfaceSunk,
                }}
              >
                <Icon name="gif" size={20} color={t.colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={attachOpen} transparent animationType="fade" onRequestClose={() => setAttachOpen(false)}>
        <View style={{ flex: 1 }}>
          <Pressable
            onPress={() => setAttachOpen(false)}
            accessibilityLabel={tr('chats.closeAttachmentsA11y')}
            style={{ flex: 1, backgroundColor: 'rgba(19,16,13,0.45)' }}
          />
          <View
            style={{
              backgroundColor: t.colors.surface,
              borderTopLeftRadius: 10,
              borderTopRightRadius: 10,
              paddingHorizontal: 20,
              paddingTop: 8,
              paddingBottom: insets.bottom + 20,
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 999,
                backgroundColor: t.colors.hairline,
                alignSelf: 'center',
                marginBottom: 14,
              }}
            />
            <Text variant="heading" style={{ marginBottom: 14 }}>{tr('chats.sendSheetTitle')}</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <AttachOption icon="images" label={tr('chats.mediaOption')} onPress={() => handlePick('mixed')} />
              <AttachOption
                icon="gif"
                label={tr('chats.gifOption')}
                onPress={() => { setAttachOpen(false); setGifsOpen(true); }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {galleryOpen && galleryItems.length > 0 ? (
        <MediaGallery
          items={galleryItems}
          index={galleryIndex}
          onClose={() => setGalleryOpen(false)}
          onChange={(i) => setGalleryIndex(i)}
        />
      ) : null}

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
        onCopy={() => { if (actionsFor) void handleCopy(actionsFor); }}
        canCopy={!!actionsFor?.body?.trim()}
        onSelectText={() => {
          if (!actionsFor) return;
          setSelectingId(actionsFor.id);
          setActionsFor(null);
        }}
        canSelectText={!!actionsFor?.body?.trim()}
        onTranslate={() => { if (actionsFor) void handleTranslate(actionsFor); }}
        canTranslate={!!actionsFor?.body?.trim()}
        translating={!!actionsFor && translatingId === actionsFor.id}
        canUnsend={!!actionsFor && actionsFor.sender_id === me}
        onUnsend={() => { if (actionsFor) handleUnsend(actionsFor); }}
        preview={actionsFor ? previewFor(actionsFor) : null}
      />
    </View>
  );
}

function AttachOption({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 88,
        borderRadius: 10,
        backgroundColor: t.colors.surfaceSunk,
      }}
    >
      <Icon name={icon} size={24} color={t.colors.accent} />
      <Text variant="caption">{label}</Text>
    </Pressable>
  );
}
