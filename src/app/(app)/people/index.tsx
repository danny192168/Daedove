import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SectionHeading } from '@/ui/SectionHeading';
import { Text } from '@/ui/Text';
import { Icon } from '@/ui/Icon';
import { Avatar } from '@/ui/Avatar';
import { Field } from '@/ui/Field';
import { ListRow } from '@/ui/ListRow';
import { EmptyState } from '@/ui/EmptyState';
import { SkeletonPeopleList } from '@/ui/Skeleton';
import { IconButton } from '@/ui/IconButton';
import { Pressable } from '@/ui/Pressable';
import { useTheme } from '@/design/theme';
import { TABBAR_FLOAT } from '@/design/tokens';
import { useLanguage } from '@/i18n/language';
import { supabase } from '@/lib/supabase';
import { useOnlineUsers } from '@/lib/presence';
import {
  searchProfiles, getContactStatus, sendRequest, acceptRequest, declineRequest,
  listIncomingRequests, listAcceptedContacts,
  type ProfileHit, type ContactStatus, type IncomingRequest,
} from '@/lib/contacts';
import { getOrCreateDirectConversation } from '@/lib/chat';
import { chatOpenToken } from '@/lib/chatThread';

function ActionButton({
  label,
  onPress,
  tone = 'primary',
  disabled,
  busy,
}: {
  label: string;
  onPress?: () => void;
  tone?: 'primary' | 'quiet';
  disabled?: boolean;
  busy?: boolean;
}) {
  const t = useTheme();
  const primary = tone === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!(disabled || busy) }}
      style={{
        minHeight: 36,
        paddingHorizontal: 16,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? t.colors.accentStrong : 'transparent',
        borderWidth: primary ? 0 : 1,
        borderColor: t.colors.border,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {busy ? (
        <ActivityIndicator size="small" color={primary ? t.colors.onAccent : t.colors.textSecondary} />
      ) : (
        <Text variant="caption" color={primary ? t.colors.onAccent : t.colors.textSecondary}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export default function People() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { t: tr } = useLanguage();
  const online = useOnlineUsers();
  const [me, setMe] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<ProfileHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [contacts, setContacts] = useState<ProfileHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMap, setStatusMap] = useState<Record<string, ContactStatus>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const loadContacts = useCallback(async () => {
    try {
      const [inc, accepted] = await Promise.all([listIncomingRequests(), listAcceptedContacts()]);
      setIncoming(inc);
      setContacts(accepted);
      setStatusMap((m) => {
        const next = { ...m };
        accepted.forEach((p) => { next[p.id] = 'accepted'; });
        inc.forEach((r) => { next[r.requester_id] = 'pending_in'; });
        return next;
      });
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setMe(user?.id ?? null);
      await loadContacts();
      setLoading(false);
    })();
  }, [loadContacts]);

  // Requests and acceptances land live: the screen listens to the `contacts`
  // table, so a request that arrives while the app is open shows up in the
  // incoming list the moment it is sent, and a request the other person
  // accepts moves into Friends without anyone pulling to refresh.
  useEffect(() => {
    if (!me) return;
    const channel = supabase
      .channel(`people:${me}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contacts' },
        () => { void loadContacts(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [me, loadContacts]);

  // Debounced search
  useEffect(() => {
    if (!me) return;
    const term = q.trim();
    if (term.length < 2) {
      void Promise.resolve().then(() => {
        setResults([]);
        setSearching(false);
      });
      return;
    }
    void Promise.resolve().then(() => setSearching(true));
    const timer = setTimeout(async () => {
      try {
        const hits = await searchProfiles(term, me);
        setResults(hits);
        const statuses: Record<string, ContactStatus> = {};
        await Promise.all(hits.map(async (h) => {
          try { statuses[h.id] = await getContactStatus(me, h.id); }
          catch { statuses[h.id] = 'none'; }
        }));
        setStatusMap((prev) => ({ ...prev, ...statuses }));
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [q, me]);

  async function connect(id: string) {
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      await sendRequest(id);
      setStatusMap((m) => ({ ...m, [id]: 'pending_out' }));
    } catch {
      // leave status as-is
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  }

  async function accept(req: IncomingRequest) {
    setBusy((b) => ({ ...b, [req.requester_id]: true }));
    try {
      await acceptRequest(req.requester_id);
      setIncoming((list) => list.filter((r) => r.requester_id !== req.requester_id));
      setContacts((list) =>
        list.some((p) => p.id === req.requester_id) ? list : [req.profile, ...list]
      );
      setStatusMap((m) => ({ ...m, [req.requester_id]: 'accepted' }));
    } finally {
      setBusy((b) => ({ ...b, [req.requester_id]: false }));
    }
  }

  async function decline(req: IncomingRequest) {
    setBusy((b) => ({ ...b, [req.requester_id]: true }));
    try {
      await declineRequest(req.requester_id);
      setIncoming((list) => list.filter((r) => r.requester_id !== req.requester_id));
      setStatusMap((m) => ({ ...m, [req.requester_id]: 'declined' }));
    } finally {
      setBusy((b) => ({ ...b, [req.requester_id]: false }));
    }
  }

  async function openChat(p: ProfileHit) {
    setBusy((b) => ({ ...b, [p.id]: true }));
    try {
      const cid = await getOrCreateDirectConversation(p.id);
      router.push({
        pathname: '/(app)/chats',
        params: { id: cid, name: p.display_name, seed: p.avatar_seed, url: p.avatar_url ?? '', t: chatOpenToken() },
      });
    } catch {
      // ignore — user can retry
    } finally {
      setBusy((b) => ({ ...b, [p.id]: false }));
    }
  }

  const searchingActive = q.trim().length >= 2;
  const showEmpty = !loading && !searchingActive && contacts.length === 0 && incoming.length === 0;

  // Friends are split by presence so the people you can talk to right now sit
  // above the rest instead of being scattered through one alphabetical list.
  const onlineContacts = contacts.filter((p) => online.has(p.id));
  const offlineContacts = contacts.filter((p) => !online.has(p.id));
  // Both lists scroll, and the floating tab capsule sits over the bottom of the
  // screen — without this the last row is unreachable.
  const bottomPad = TABBAR_FLOAT + insets.bottom + 24;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <ScreenHeader
          title={tr('people.title')}
          subtitle={tr('people.subtitle')}
        />
        <Field
          icon="search"
          value={q}
          onChangeText={setQ}
          placeholder={tr('people.searchPlaceholder')}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          trailing={
            searching ? (
              <ActivityIndicator size="small" color={t.colors.textTertiary} />
            ) : q ? (
              <Pressable onPress={() => setQ('')} accessibilityLabel={tr('people.clearSearchA11y')} style={{ padding: 6 }}>
                <Icon name="close" size={18} color={t.colors.textTertiary} />
              </Pressable>
            ) : null
          }
        />
      </View>

      {loading ? (
        <SkeletonPeopleList count={8} />
      ) : searchingActive ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: bottomPad }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {results.length === 0 && !searching ? (
            <EmptyState
              title={tr('people.noOneFound')}
              caption={tr('people.noOneFoundCaption', { query: q.trim() })}
            />
          ) : (
            <>
              {results.length ? (
                <View style={{ paddingHorizontal: 20 }}>
                  <SectionHeading title={tr('people.resultsCount', { count: results.length })} top={4} />
                </View>
              ) : null}
              {results.map((p) => {
                const st = statusMap[p.id] ?? 'none';
                return (
                  <ListRow
                    key={p.id}
                    rule={false}
                    avatar={
                      <Avatar
                        seed={p.avatar_seed}
                        url={p.avatar_url}
                        name={p.display_name}
                        size={46}
                        presence={online.has(p.id) ? 'online' : null}
                        ringColor={t.colors.bg}
                      />
                    }
                    title={p.display_name}
                    subtitle={`@${p.handle}`}
                    preview={p.bio}
                    trailing={
                      st === 'none' ? (
                        <ActionButton label={tr('people.connect')} busy={busy[p.id]} onPress={() => connect(p.id)} />
                      ) : st === 'pending_out' ? (
                        <ActionButton label={tr('people.pending')} tone="quiet" disabled />
                      ) : st === 'pending_in' ? (
                        <ActionButton
                          label={tr('people.accept')}
                          busy={busy[p.id]}
                          onPress={() => accept({ requester_id: p.id, created_at: '', profile: p })}
                        />
                      ) : st === 'accepted' ? (
                        <ActionButton
                          label={tr('people.message')}
                          busy={busy[p.id]}
                          onPress={() => openChat(p)}
                        />
                      ) : (
                        <ActionButton label={tr('people.declined')} tone="quiet" disabled />
                      )
                    }
                  />
                );
              })}
            </>
          )}
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: bottomPad }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {incoming.length ? (
            <View style={{ marginBottom: 14 }}>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeading title={tr('people.requests', { count: incoming.length })} top={8} />
              </View>
              {incoming.map((r, i) => (
                <View
                  key={r.requester_id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: t.colors.hairline,
                  }}
                >
                  <Avatar
                    seed={r.profile.avatar_seed}
                    url={r.profile.avatar_url}
                    name={r.profile.display_name}
                    size={46}
                    presence={online.has(r.requester_id) ? 'online' : null}
                    ringColor={t.colors.bg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="title" numberOfLines={1}>{r.profile.display_name}</Text>
                    <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1}>
                      @{r.profile.handle}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <IconButton
                      icon="close"
                      label={tr('people.declineA11y', { name: r.profile.display_name })}
                      size={19}
                      disabled={busy[r.requester_id]}
                      onPress={() => decline(r)}
                    />
                    <ActionButton
                      label={tr('people.accept')}
                      busy={busy[r.requester_id]}
                      onPress={() => accept(r)}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {onlineContacts.length ? (
            <View>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeading
                  title={tr('people.onlineNow', { count: onlineContacts.length })}
                  top={incoming.length ? 8 : 4}
                />
              </View>
              {onlineContacts.map((p) => (
                <ListRow
                  key={p.id}
                  rule={false}
                  avatar={
                    <Avatar
                      seed={p.avatar_seed}
                      url={p.avatar_url}
                      name={p.display_name}
                      size={46}
                      presence="online"
                      ringColor={t.colors.bg}
                    />
                  }
                  title={p.display_name}
                  subtitle={`@${p.handle}`}
                  preview={p.bio}
                  onPress={() => openChat(p)}
                  trailing={<Icon name="chevronRight" size={18} color={t.colors.textTertiary} />}
                />
              ))}
            </View>
          ) : null}

          {offlineContacts.length ? (
            <View>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeading
                  title={tr('people.yourPeople', { count: offlineContacts.length })}
                  top={8}
                />
              </View>
              {offlineContacts.map((p) => (
                <ListRow
                  key={p.id}
                  rule={false}
                  avatar={
                    <Avatar
                      seed={p.avatar_seed}
                      url={p.avatar_url}
                      name={p.display_name}
                      size={46}
                      ringColor={t.colors.bg}
                    />
                  }
                  title={p.display_name}
                  subtitle={`@${p.handle}`}
                  preview={p.bio}
                  onPress={() => openChat(p)}
                  trailing={<Icon name="chevronRight" size={18} color={t.colors.textTertiary} />}
                />
              ))}
            </View>
          ) : null}

          {contacts.length === 0 ? (
            showEmpty ? (
              <EmptyState
                title={tr('people.noOneHere')}
                caption={tr('people.noOneHereCaption')}
              />
            ) : (
              <EmptyState
                title={tr('people.searchToConnect')}
                caption={tr('people.searchToConnectCaption')}
              />
            )
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}
