import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Alert, BackHandler, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/ui/Screen';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { Icon } from '@/ui/Icon';
import { Avatar } from '@/ui/Avatar';
import { Field } from '@/ui/Field';
import { Pressable } from '@/ui/Pressable';
import { SkeletonPulse } from '@/ui/Skeleton';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import {
  getMyProfile, updateMyProfile, validateHandle, isHandleAvailable,
  uploadAvatar, isProfileComplete, type Profile,
} from '@/lib/profile';

type Props = {
  /**
   * `onboarding` finishes the first-run flow (sends the user into the app),
   * `settings` is the "Edit profile" screen pushed over the tabs.
   */
  variant: 'onboarding' | 'settings';
};

type Snapshot = {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
};

/**
 * The profile form, shared by first-run onboarding and the settings editor.
 *
 * The form is on screen from the first frame; only values that are still in
 * flight are bones, so nothing re-flows when the profile arrives.
 */
export function ProfileEditor({ variant }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { t: tr } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarSeed, setAvatarSeed] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  /** The picked file, shown immediately while the upload runs. */
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What the profile looked like when it loaded — the dirty-check baseline. */
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  /** True while the profile fetch is in flight — show inline skeletons. */
  const loading = profile === null;

  useEffect(() => {
    (async () => {
      try {
        const p = await getMyProfile();
        setProfile(p);
        if (p) {
          const nextHandle = p.handle.startsWith('user_') ? '' : p.handle;
          const nextName = p.display_name === 'New user' ? '' : p.display_name;
          const nextBio = p.bio ?? '';
          setHandle(nextHandle);
          setDisplayName(nextName);
          setBio(nextBio);
          setAvatarSeed(p.avatar_seed);
          setAvatarUrl(p.avatar_url);
          setSnapshot({
            handle: nextHandle,
            displayName: nextName,
            bio: nextBio,
            avatarUrl: p.avatar_url,
          });
        }
      } catch (e: any) {
        setError(e?.message ?? tr('onboarding.failedLoadProfile'));
        // Mark as loaded even on error so we don't show skeletons forever.
        setProfile({} as Profile);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced handle availability check
  useEffect(() => {
    if (!handle) { void Promise.resolve().then(() => setHandleStatus('idle')); return; }
    const vErr = validateHandle(handle);
    if (vErr) { void Promise.resolve().then(() => setHandleStatus('invalid')); return; }
    void Promise.resolve().then(() => setHandleStatus('checking'));
    const timer = setTimeout(async () => {
      try {
        const ok = await isHandleAvailable(handle, profile?.id);
        setHandleStatus(ok ? 'ok' : 'taken');
      } catch {
        setHandleStatus('idle');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [handle, profile?.id]);

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(tr('onboarding.permissionNeeded'), tr('onboarding.photoAccess'));
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const picked = res.assets[0].uri;
    // Show the file the user just picked straight away — the round trip to
    // storage should never look like nothing happened.
    setLocalUri(picked);
    try {
      setSubmitting(true);
      const url = await uploadAvatar(picked);
      setAvatarUrl(url);
      setLocalUri(null);
    } catch (e: any) {
      setLocalUri(null);
      Alert.alert(tr('onboarding.uploadFailed'), e?.message ?? tr('common.tryAgain'));
    } finally {
      setSubmitting(false);
    }
  }

  async function submit() {
    setError(null);
    const vErr = validateHandle(handle);
    if (vErr) { setError(vErr); return; }
    if (handleStatus !== 'ok' && handleStatus !== 'idle') {
      const unchanged = profile && handle === profile.handle;
      if (!unchanged) { setError(tr('onboarding.handleUnavailable')); return; }
    }
    if (!displayName.trim()) { setError(tr('onboarding.displayNameRequired')); return; }
    setSubmitting(true);
    try {
      await updateMyProfile({
        handle,
        display_name: displayName.trim(),
        bio: bio.trim() || null,
        avatar_seed: avatarSeed || profile?.avatar_seed || '',
        avatar_style: avatarUrl ? 'upload' : 'cats',
        avatar_url: avatarUrl,
      });
      if (variant === 'settings') {
        // Pushed over the tabs: popping back keeps settings mounted, so the
        // freshly saved profile is picked up by its focus effect with no
        // navigator swap and no white flash.
        router.back();
      } else {
        router.replace(isProfileComplete(profile) ? '/(app)/settings' : '/(app)/chats');
      }
    } catch (e: any) {
      setError(e?.message ?? tr('onboarding.failedSaveProfile'));
    } finally {
      setSubmitting(false);
    }
  }

  const previewSeed = avatarSeed || profile?.avatar_seed || 'seed';
  const previewUrl = localUri || avatarUrl;
  const editing = isProfileComplete(profile);

  const dirty =
    variant === 'settings' &&
    !!snapshot &&
    (handle !== snapshot.handle ||
      displayName !== snapshot.displayName ||
      bio !== snapshot.bio ||
      avatarUrl !== snapshot.avatarUrl ||
      !!localUri);

  /** Close the editor, asking first when there is unsaved work. */
  function close() {
    if (!dirty) { router.back(); return; }
    Alert.alert(tr('onboarding.discardTitle'), tr('onboarding.discardBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('onboarding.discardAction'), style: 'destructive', onPress: () => router.back() },
      { text: tr('onboarding.saveChanges'), onPress: () => { void submit(); } },
    ]);
  }

  // Android hardware back has to run through the same guard, or it would drop
  // the edits silently. Refs keep the listener registered once while always
  // seeing the latest form state (synced in an effect, never during render).
  const closeRef = useRef<() => void>(() => {});
  const dirtyRef = useRef(false);

  useEffect(() => {
    closeRef.current = close;
    dirtyRef.current = dirty;
  });

  useEffect(() => {
    if (variant !== 'settings') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!dirtyRef.current) return false;
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, [variant]);

  return (
    <Screen padded={false} keyboard>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 4 }}>
          <ScreenHeader
            title={editing ? tr('onboarding.profileTitleEdit') : tr('onboarding.profileTitleSetup')}
            compact
            leftAction={
              variant === 'settings' ? (
                <Pressable
                  onPress={close}
                  accessibilityRole="button"
                  accessibilityLabel={tr('common.back')}
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.surfaceSunk }}
                >
                  <Icon name="arrowLeft" size={20} color={t.colors.textSecondary} />
                </Pressable>
              ) : undefined
            }
          />
        </View>

        {/* Avatar — a bone until the profile (or the picked file) is known */}
        <View style={{ marginTop: 8, alignItems: 'center' }}>
          {loading ? (
            <SkeletonPulse width={96} height={96} radius={48} />
          ) : (
            <Avatar seed={previewSeed} url={previewUrl} name={displayName || profile?.display_name} size={96} />
          )}
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 12 }}>
            <Pressable
              onPress={pickPhoto}
              accessibilityRole="button"
              accessibilityLabel={tr('onboarding.uploadPhotoA11y')}
              disabled={submitting || loading}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                height: 36,
                paddingHorizontal: 12,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: t.colors.hairline,
                backgroundColor: t.colors.surface,
                opacity: submitting || loading ? 0.5 : 1,
              }}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={t.colors.accent} />
              ) : (
                <Icon name="camera" size={16} color={t.colors.accent} />
              )}
              <Text variant="caption" color={t.colors.accentStrong}>{tr('onboarding.uploadPhoto')}</Text>
            </Pressable>
            {previewUrl && !loading ? (
              <Pressable
                onPress={() => { setLocalUri(null); setAvatarUrl(null); }}
                accessibilityRole="button"
                accessibilityLabel={tr('onboarding.useCatInstead')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  height: 36,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: t.colors.hairline,
                  backgroundColor: t.colors.surface,
                }}
              >
                <Icon name="seekBack" size={16} color={t.colors.textSecondary} />
                <Text variant="caption" color={t.colors.textSecondary}>{tr('onboarding.useCatInstead')}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 12, marginTop: 16 }}>
          <Field
            label={tr('onboarding.handleLabel')}
            icon="atSign"
            value={handle}
            onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder={tr('onboarding.handlePlaceholder')}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            loading={loading}
            helper={tr('onboarding.handleHelper')}
            error={
              handleStatus === 'taken' ? tr('onboarding.handleTaken')
                : handleStatus === 'invalid' ? tr('onboarding.handleInvalid')
                  : null
            }
            trailing={
              handleStatus === 'checking' ? (
                <ActivityIndicator size="small" color={t.colors.textTertiary} />
              ) : handleStatus === 'ok' ? (
                <Icon name="check" size={18} color={t.colors.success} />
              ) : null
            }
          />

          <Field
            label={tr('onboarding.displayNameLabel')}
            icon="idCard"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={tr('onboarding.displayNamePlaceholder')}
            maxLength={40}
            loading={loading}
          />

          <Field
            label={tr('onboarding.bioLabel')}
            icon="notes"
            value={bio}
            onChangeText={setBio}
            placeholder={tr('onboarding.bioPlaceholder')}
            maxLength={160}
            multiline
            loading={loading}
            helper={tr('onboarding.bioHelper', { count: bio.length })}
            style={{ minHeight: 60, textAlignVertical: 'top' }}
          />
        </View>

        {error && !loading ? (
          <View style={{ marginTop: 12, paddingHorizontal: 20 }}>
            <Text variant="caption" color={t.colors.danger} style={{ textAlign: 'center' }}>
              {error}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Primary action pinned to the bottom edge — always reachable with a
          thumb, never below the fold. */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 12),
          borderTopWidth: 1,
          borderTopColor: t.colors.hairline,
          backgroundColor: t.colors.bg,
        }}
      >
        {loading ? (
          <SkeletonPulse width="100%" height={48} radius={999} />
        ) : (
          <Button
            label={editing ? tr('onboarding.saveProfile') : tr('onboarding.continue')}
            icon={editing ? 'check' : 'chevronRight'}
            onPress={submit}
            loading={submitting}
            full
          />
        )}
      </View>
    </Screen>
  );
}
