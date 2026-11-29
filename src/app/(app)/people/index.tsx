import React, { useEffect, useState } from 'react';
import { View, TextInput, ActivityIndicator, Pressable } from 'react-native';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { Avatar } from '@/ui/Avatar';
import { useTheme } from '@/design/theme';
import { supabase } from '@/lib/supabase';
import {
  searchProfiles, getContactStatus, sendRequest, acceptRequest, declineRequest,
  listIncomingRequests, type ProfileHit, type ContactStatus, type IncomingRequest,
} from '@/lib/contacts';
import { router } from 'expo-router';
import { getOrCreateDirectConversation } from '@/lib/chat';

export default function People() {
  const t = useTheme();
  const [me, setMe] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<ProfileHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [loadingIncoming, setLoadingIncoming] = useState(true);
  const [statusMap, setStatusMap] = useState<Record<string, ContactStatus>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setMe(user?.id ?? null);
      try {
        const inc = await listIncomingRequests();
        setIncoming(inc);
      } catch {}
      setLoadingIncoming(false);
    })();
  }, []);

  // Debounced search
  useEffect(() => {
    if (!me) return;
    if (q.trim().length < 2) return;
    void Promise.resolve().then(() => setSearching(true));
    const timer = setTimeout(async () => {
      try {
        const hits = await searchProfiles(q, me);
        setResults(hits);
        // fetch statuses in parallel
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
      // ignore; status stays
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  }

  async function accept(req: IncomingRequest) {
    setBusy((b) => ({ ...b, [req.requester_id]: true }));
    try {
      await acceptRequest(req.requester_id);
      setIncoming((list) => list.filter((r) => r.requester_id !== req.requester_id));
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

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 }}>
        <Text variant="display">People</Text>
        <View style={{
          marginTop: 12, height: 40, borderRadius: 6, backgroundColor: t.colors.surface,
          borderWidth: 1, borderColor: t.colors.hairline, paddingHorizontal: 12,
          flexDirection: 'row', alignItems: 'center',
        }}>
          <TextInput
            value={q} onChangeText={setQ} placeholder="Search by name or @handle"
            placeholderTextColor={t.colors.textTertiary}
            style={{ flex: 1, color: t.colors.text, fontFamily: 'InstrumentSans', fontSize: 15 }}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searching ? <ActivityIndicator size="small" /> : null}
        </View>
      </View>

      {/* Incoming requests */}
      {loadingIncoming ? null : incoming.length > 0 ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
          <Text variant="caption" color={t.colors.textTertiary} style={{ marginBottom: 8 }}>
            Requests ({incoming.length})
          </Text>
          {incoming.map((r) => (
            <View key={r.requester_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 14 }}>
              <Avatar seed={r.profile.avatar_seed} url={r.profile.avatar_url} name={r.profile.display_name} size={42} />
              <View style={{ flex: 1 }}>
                <Text variant="title">{r.profile.display_name}</Text>
                <Text variant="caption" color={t.colors.textTertiary}>@{r.profile.handle}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => decline(r)} disabled={busy[r.requester_id]}
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: t.colors.hairline }}>
                  <Text variant="caption" color={t.colors.textSecondary}>Decline</Text>
                </Pressable>
                <Pressable onPress={() => accept(r)} disabled={busy[r.requester_id]}
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: t.colors.accent }}>
                  <Text variant="caption" color={t.colors.onAccent}>Accept</Text>
                </Pressable>
              </View>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: t.colors.hairline, marginTop: 8 }} />
        </View>
      ) : null}

      {/* Search results */}
      <View style={{ flex: 1 }}>
        {q.trim().length < 2 ? (
          <Box style={{ alignItems: 'center', marginTop: 40 }}>
            <Text variant="heading" color={t.colors.textSecondary}>Find people</Text>
            <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6, textAlign: 'center' }}>
              Search by name or @handle to connect.
            </Text>
          </Box>
        ) : results.length === 0 && !searching ? (
          <Box style={{ alignItems: 'center', marginTop: 40 }}>
            <Text variant="caption" color={t.colors.textTertiary}>No one found.</Text>
          </Box>
        ) : (
          results.map((p) => {
            const st = statusMap[p.id] ?? 'none';
            return (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 14 }}>
                <Avatar seed={p.avatar_seed} url={p.avatar_url} name={p.display_name} size={42} />
                <View style={{ flex: 1 }}>
                  <Text variant="title">{p.display_name}</Text>
                  <Text variant="caption" color={t.colors.textTertiary}>@{p.handle}</Text>
                  {p.bio ? <Text variant="caption" color={t.colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>{p.bio}</Text> : null}
                </View>
                {st === 'none' ? (
                  <Pressable onPress={() => connect(p.id)} disabled={busy[p.id]}
                    style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, backgroundColor: t.colors.accent }}>
                    <Text variant="caption" color={t.colors.onAccent}>{busy[p.id] ? '…' : 'Connect'}</Text>
                  </Pressable>
                ) : st === 'pending_out' ? (
                  <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: t.colors.hairline }}>
                    <Text variant="caption" color={t.colors.textTertiary}>Pending</Text>
                  </View>
                ) : st === 'pending_in' ? (
                  <Pressable onPress={() => accept({ requester_id: p.id, created_at: '', profile: p } as any)} disabled={busy[p.id]}
                    style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, backgroundColor: t.colors.accent }}>
                    <Text variant="caption" color={t.colors.onAccent}>Accept</Text>
                  </Pressable>
                ) : st === 'accepted' ? (
                  <Pressable onPress={async () => {
                    try {
                      const cid = await getOrCreateDirectConversation(p.id);
                      router.push(`/(app)/chats?id=${cid}`);
                    } catch {}
                  }} disabled={busy[p.id]}
                    style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, backgroundColor: t.colors.accent }}>
                    <Text variant="caption" color={t.colors.onAccent}>Message</Text>
                  </Pressable>
                ) : (
                  <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: t.colors.hairline }}>
                    <Text variant="caption" color={t.colors.textTertiary}>Declined</Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </Screen>
  );
}
