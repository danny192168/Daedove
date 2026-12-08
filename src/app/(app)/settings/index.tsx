import React, { useCallback, useState } from 'react';
import { View, Switch, Alert, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { Screen } from '@/ui/Screen';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SectionHeading } from '@/ui/SectionHeading';
import { Text } from '@/ui/Text';
import { Icon, type IconName } from '@/ui/Icon';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Pressable } from '@/ui/Pressable';
import { useTheme, useThemeStore, type Mode } from '@/design/theme';
import { TABBAR_FLOAT } from '@/design/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/i18n/language';
import { signOut } from '@/lib/auth';
import { getMyProfile, updateMyProfile, uploadAvatar, type Profile } from '@/lib/profile';
import { setPresenceEnabled } from '@/lib/presence';
import { supabase } from '@/lib/supabase';

const MODES: {
  key: Mode;
  labelKey: 'settings.system' | 'settings.light' | 'settings.dark';
  icon: IconName;
}[] = [
  { key: 'system', labelKey: 'settings.system', icon: 'themeAuto' },
  { key: 'light', labelKey: 'settings.light', icon: 'themeLight' },
  { key: 'dark', labelKey: 'settings.dark', icon: 'themeDark' },
];

const LANGUAGES: { key: 'en' | 'ko'; labelKey: 'settings.english' | 'settings.korean' }[] = [
  { key: 'en', labelKey: 'settings.english' },
  { key: 'ko', labelKey: 'settings.korean' },
];

/** Hairline that stops at the text column, not the icon column. */
function RowRule() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: 54 }} />;
}

function Row({
  icon,
  label,
  detail,
  onPress,
  trailing,
  last = false,
}: {
  icon: IconName;
  label: string;
  detail?: string | null;
  onPress?: () => void;
  trailing?: React.ReactNode;
  last?: boolean;
}) {
  const t = useTheme();
  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 56,
        paddingVertical: 8,
        paddingHorizontal: 4,
      }}
    >
      <Icon name={icon} size={20} color={t.colors.textSecondary} />
      <Text variant="body" style={{ flex: 1 }} numberOfLines={2}>{label}</Text>
      {detail ? (
        <Text variant="micro" color={t.colors.textTertiary} mono numberOfLines={1}>{detail}</Text>
      ) : null}
      {trailing ?? (onPress ? <Icon name="chevronRight" size={18} color={t.colors.textTertiary} /> : null)}
    </View>
  );

  return (
    <View>
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
          {body}
        </Pressable>
      ) : (
        body
      )}
      {!last ? <RowRule /> : null}
    </View>
  );
}

/** Segmented control — a neutral ink thumb marks the current choice. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        gap: 4,
        padding: 4,
        borderRadius: 999,
        backgroundColor: t.colors.surfaceSunk,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.colors.hairline,
      }}
    >
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            haptic="selection"
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              minHeight: 42,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              flexDirection: 'row',
              backgroundColor: active ? t.colors.text : 'transparent',
            }}
          >
            {o.icon ? (
              <Icon
                name={o.icon}
                size={16}
                color={active ? t.colors.bg : t.colors.textTertiary}
              />
            ) : null}
            <Text
              variant="micro"
              color={active ? t.colors.bg : t.colors.textTertiary}
              style={{ letterSpacing: 0.2, fontWeight: active ? '600' : '500' }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const setMode = useThemeStore((s) => s.setMode);
  const mode = useThemeStore((s) => s.mode);
  const { t: tr, language, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savingDiscoverable, setSavingDiscoverable] = useState(false);
  const [showOnline, setShowOnline] = useState(true);
  const [savingPresence, setSavingPresence] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  async function pickProfilePhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(tr('onboarding.permissionNeeded'), tr('onboarding.photoAccess'));
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    try {
      setUploadingAvatar(true);
      const url = await uploadAvatar(res.assets[0].uri);
      setAvatarUrl(url);
      await updateMyProfile({ avatar_url: url, avatar_style: 'upload' });
      setProfile((p) => (p ? { ...p, avatar_url: url } : p));
    } catch {
      Alert.alert(tr('onboarding.uploadFailed'), tr('common.tryAgain'));
    } finally {
      setUploadingAvatar(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      getMyProfile().then(setProfile).catch(() => {});
      supabase.auth
        .getUser()
        .then(({ data }) => setShowOnline(data.user?.user_metadata?.show_online !== false))
        .catch(() => {});
    }, [])
  );

  async function toggleDiscoverable(value: boolean) {
    if (!profile || savingDiscoverable) return;
    const previous = profile.is_discoverable;
    setProfile({ ...profile, is_discoverable: value });
    setSavingDiscoverable(true);
    try {
      await updateMyProfile({ is_discoverable: value });
    } catch {
      setProfile({ ...profile, is_discoverable: previous });
      Alert.alert(tr('settings.couldNotSave'), tr('settings.couldNotSaveBody'));
    } finally {
      setSavingDiscoverable(false);
    }
  }

  async function togglePresence(value: boolean) {
    if (savingPresence) return;
    const previous = showOnline;
    setShowOnline(value);
    setSavingPresence(true);
    try {
      await setPresenceEnabled(value);
    } catch {
      setShowOnline(previous);
      Alert.alert(tr('settings.couldNotSave'), tr('settings.couldNotSaveBody'));
    } finally {
      setSavingPresence(false);
    }
  }

  function confirmSignOut() {
    Alert.alert(tr('settings.signOutConfirmTitle'), tr('settings.signOutConfirmBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('settings.signOut'), style: 'destructive', onPress: () => { void signOut(); } },
    ]);
  }

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 + TABBAR_FLOAT + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={tr('settings.title')}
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

        {/* Profile — flat, hairline-bounded, no card */}
        <View style={{ paddingVertical: 16 }}>
          <View style={{ alignItems: 'center', position: 'relative', marginBottom: 10 }}>
            <Avatar
              seed={profile?.avatar_seed ?? 'seed'}
              url={avatarUrl || profile?.avatar_url}
              name={profile?.display_name}
              size={88}
            />
            <Pressable
              onPress={pickProfilePhoto}
              disabled={uploadingAvatar}
              accessibilityRole="button"
              accessibilityLabel={tr('onboarding.uploadPhotoA11y')}
              style={{
                position: 'absolute',
                right: 6,
                bottom: 6,
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: uploadingAvatar ? t.colors.surfaceSunk : t.colors.accentStrong,
              }}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color={t.colors.onAccent} />
              ) : (
                <Icon name="camera" size={16} color={t.colors.onAccent} />
              )}
            </Pressable>
          </View>
          <Text variant="heading" numberOfLines={1} style={{ textAlign: 'center' }}>
            {profile?.display_name ?? tr('settings.profileFallbackName')}
          </Text>
          <Text variant="caption" color={t.colors.textSecondary} mono numberOfLines={1} style={{ marginTop: 2, textAlign: 'center' }}>
            @{profile?.handle ?? '—'}
          </Text>
          {profile?.bio ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 }}>
              <Icon name="notes" size={16} color={t.colors.textSecondary} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={t.colors.textSecondary}>{profile.bio}</Text>
              </View>
            </View>
          ) : (
            <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 12 }}>
              {tr('settings.noBio')}
            </Text>
          )}
          <View style={{ marginTop: 14 }}>
            <Button
              label={tr('settings.editProfile')}
              variant="ghost"
              icon="edit"
              full
              onPress={() => router.push('/(auth)/onboarding')}
            />
          </View>
        </View>

        <SectionHeading title={tr('settings.sectionPrivacy')} top={4} bottom={8} />
        <Row
          icon="compass"
          label={tr('settings.discoverable')}
          detail={profile?.is_discoverable ? tr('settings.discoverableDetailOn') : tr('settings.discoverableDetailOff')}
          trailing={
            <Switch
              value={!!profile?.is_discoverable}
              onValueChange={toggleDiscoverable}
              disabled={!profile || savingDiscoverable}
              trackColor={{ false: t.colors.hairline, true: t.colors.accent }}
              thumbColor={t.colors.surface}
              ios_backgroundColor={t.colors.hairline}
              accessibilityLabel={tr('settings.discoverableA11y')}
            />
          }
        />
        <Row
          icon="eye"
          label={tr('settings.showOnlineStatus')}
          last
          trailing={
            <Switch
              value={showOnline}
              onValueChange={togglePresence}
              disabled={savingPresence}
              trackColor={{ false: t.colors.hairline, true: t.colors.accent }}
              thumbColor={t.colors.surface}
              ios_backgroundColor={t.colors.hairline}
              accessibilityLabel={tr('settings.showOnlineStatusA11y')}
            />
          }
        />
        <Text variant="micro" color={t.colors.textTertiary} style={{ marginTop: 10, lineHeight: 16 }}>
          {tr('settings.showOnlineStatusHelper')}
        </Text>

        <SectionHeading title={tr('settings.sectionAppearance')} top={28} bottom={12} />
        <Segmented<Mode>
          label={tr('settings.sectionAppearance')}
          value={mode}
          onChange={setMode}
          options={MODES.map((m) => ({ key: m.key, label: tr(m.labelKey), icon: m.icon }))}
        />

        <SectionHeading title={tr('settings.sectionLanguage')} top={28} bottom={12} />
        <Segmented<'en' | 'ko'>
          label={tr('settings.sectionLanguage')}
          value={language}
          onChange={setLanguage}
          options={LANGUAGES.map((l) => ({ key: l.key, label: tr(l.labelKey) }))}
        />

        <SectionHeading title={tr('settings.sectionAbout')} top={28} bottom={12} />
        <Row icon="info" label={tr('settings.version')} detail={version} last />

        <View style={{ marginTop: 28 }}>
          <Button label={tr('settings.signOut')} variant="danger" icon="logOut" full onPress={confirmSignOut} />
        </View>
      </ScrollView>
    </Screen>
  );
}
