import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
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

/**
 * The profile form, shared by first-run onboarding and the settings editor.
 *
 * Both entry points fetch the same profile and paint the same layout, so the
 * screen never swaps from a placeholder to a different-looking form — the
 * skeleton blocks sit exactly where the real fields land.
 */
export function ProfileEditor({ variant }: Props) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarSeed, setAvatarSeed] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** True while the profile fetch is in flight — show inline skeletons. */
  const loading = profile === null;

  useEffect(() => {
    (async () => {
      try {
        const p = await getMyProfile();
        setProfile(p);
        if (p) {
          setHandle(p.handle.startsWith('user_') ? '' : p.handle);
          setDisplayName(p.display_name === 'New user' ? '' : p.display_name);
          setBio(p.bio ?? '');
          setAvatarSeed(p.avatar_seed);
          setAvatarUrl(p.avatar_url);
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
    try {
      setSubmitting(true);
      const url = await uploadAvatar(res.assets[0].uri);
      setAvatarUrl(url);
    } catch (e: any) {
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

  const previewSeed = avatarUrl ? (avatarSeed || 'seed') : (avatarSeed || profile?.avatar_seed || 'seed');
  const previewUrl = avatarUrl || null;
  const editing = isProfileComplete(profile);

  return (
    <Screen scroll keyboard padded={false}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <ScreenHeader
          title={editing ? tr('onboarding.profileTitleEdit') : tr('onboarding.profileTitleSetup')}
          subtitle={tr('onboarding.profileSubtitle')}
          leftAction={
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel={tr('common.back')}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.surfaceSunk }}
            >
              <Icon name="arrowLeft" size={20} color={t.colors.textSecondary} />
            </Pressable>
          }
        />
      </View>

      {/* Avatar — skeleton while loading, real once profile arrives */}
      <View style={{ marginTop: 26, alignItems: 'center' }}>
        <View style={{ position: 'relative', marginBottom: 14 }}>
          {loading ? (
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: t.colors.surfaceSunk }}>
              <SkeletonPulse width={120} height={120} radius={60} />
            </View>
          ) : (
            <Avatar seed={previewSeed} url={previewUrl} name={displayName || profile?.display_name} size={120} />
          )}
        </View>
        {loading ? (
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', flexWrap: 'wrap', opacity: 0.45 }}>
            <SkeletonPulse width={150} height={40} radius={20} />
            <SkeletonPulse width={110} height={40} radius={20} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Pressable
              onPress={pickPhoto}
              accessibilityRole="button"
              accessibilityLabel={tr('onboarding.uploadPhotoA11y')}
              disabled={submitting}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 40,
                paddingHorizontal: 14,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: t.colors.hairline,
                backgroundColor: submitting ? t.colors.surfaceSunk : 'transparent',
                opacity: submitting ? 0.5 : 1,
              }}
            >
              <Icon name="camera" size={17} color={t.colors.accent} />
              <Text variant="caption" color={t.colors.accentStrong}>{tr('onboarding.uploadPhoto')}</Text>
            </Pressable>
          </View>
        )}
        {avatarUrl && !loading ? (
          <Pressable onPress={() => setAvatarUrl(null)} style={{ marginTop: 10, padding: 6 }}>
            <Text variant="micro" color={t.colors.textTertiary}>{tr('onboarding.useCatInstead')}</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={{ marginTop: 26, paddingHorizontal: 20, gap: 18, opacity: 0.45 }}>
          <SkeletonPulse width={'100%'} height={48} radius={10} />
          <SkeletonPulse width={'100%'} height={48} radius={10} />
          <SkeletonPulse width={'100%'} height={88} radius={10} />
        </View>
      ) : (
        <View style={{ paddingHorizontal: 20, gap: 18 }}>
          <Field
            label={tr('onboarding.handleLabel')}
            icon="atSign"
            value={handle}
            onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder={tr('onboarding.handlePlaceholder')}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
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
          />

          <Field
            label={tr('onboarding.bioLabel')}
            icon="notes"
            value={bio}
            onChangeText={setBio}
            placeholder={tr('onboarding.bioPlaceholder')}
            maxLength={160}
            multiline
            helper={tr('onboarding.bioHelper', { count: bio.length })}
            style={{ minHeight: 88, textAlignVertical: 'top' }}
          />
        </View>
      )}

      {error && !loading ? (
        <View style={{ marginTop: 16, paddingHorizontal: 20 }}>
          <Text variant="caption" color={t.colors.danger} style={{ textAlign: 'center' }}>
            {error}
          </Text>
        </View>
      ) : null}

      <View style={{ marginTop: 26, paddingHorizontal: 20 }}>
        <Button
          label={editing ? tr('onboarding.saveProfile') : tr('onboarding.continue')}
          icon={editing ? 'check' : 'chevronRight'}
          onPress={submit}
          loading={submitting}
          full
        />
      </View>

      {editing && !loading ? (
        <View style={{ marginTop: 10, paddingHorizontal: 20 }}>
          <Button label={tr('common.cancel')} variant="ghost" full onPress={() => router.back()} />
        </View>
      ) : null}
    </Screen>
  );
}
