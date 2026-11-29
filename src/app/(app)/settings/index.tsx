import React, { useCallback, useState } from 'react';
import { View, Switch, Alert, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Screen } from '@/ui/Screen';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { Text } from '@/ui/Text';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Pressable } from '@/ui/Pressable';
import { useTheme, useThemeStore, type Mode } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { signOut } from '@/lib/auth';
import { getMyProfile, updateMyProfile, type Profile } from '@/lib/profile';

const MODES: { key: Mode; labelKey: 'settings.system' | 'settings.light' | 'settings.dark'; icon: React.ComponentProps<typeof MaterialIcons>['name'] }[] = [
  { key: 'system', labelKey: 'settings.system', icon: 'brightness-auto' },
  { key: 'light', labelKey: 'settings.light', icon: 'light-mode' },
  { key: 'dark', labelKey: 'settings.dark', icon: 'dark-mode' },
];

const LANGUAGES: { key: 'en' | 'ko'; labelKey: 'settings.english' | 'settings.korean' }[] = [
  { key: 'en', labelKey: 'settings.english' },
  { key: 'ko', labelKey: 'settings.korean' },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text
      variant="micro"
      color={t.colors.textTertiary}
      style={{ textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 8, marginTop: 26 }}
    >
      {children}
    </Text>
  );
}

function SettingsRow({
  icon,
  label,
  detail,
  onPress,
  trailing,
  last = false,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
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
        gap: 12,
        minHeight: 52,
        paddingVertical: 8,
        paddingHorizontal: 12,
      }}
    >
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 6,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: t.colors.surfaceSunk,
        }}
      >
        <MaterialIcons name={icon} size={17} color={t.colors.textSecondary} />
      </View>
      <Text variant="body" style={{ flex: 1 }}>{label}</Text>
      {detail ? (
        <Text variant="micro" color={t.colors.textTertiary} mono numberOfLines={1}>{detail}</Text>
      ) : null}
      {trailing ?? (onPress ? (
        <MaterialIcons name="chevron-right" size={20} color={t.colors.textTertiary} />
      ) : null)}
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
      {!last ? (
        <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: 54 }} />
      ) : null}
    </View>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        borderRadius: 10,
        borderWidth: 1,
        borderColor: t.colors.hairline,
        backgroundColor: t.colors.surface,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  );
}

export default function Settings() {
  const t = useTheme();
  const setMode = useThemeStore((s) => s.setMode);
  const mode = useThemeStore((s) => s.mode);
  const { t: tr, language, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savingDiscoverable, setSavingDiscoverable] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getMyProfile().then(setProfile).catch(() => {});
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
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title={tr('settings.title')} />

        {/* Profile card */}
        <View
          style={{
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.colors.hairline,
            backgroundColor: t.colors.surface,
            padding: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar
              seed={profile?.avatar_seed ?? 'seed'}
              url={profile?.avatar_url}
              name={profile?.display_name}
              size={60}
            />
            <View style={{ flex: 1 }}>
              <Text variant="heading" numberOfLines={1}>{profile?.display_name ?? tr('settings.profileFallbackName')}</Text>
              <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1}>
                @{profile?.handle ?? '—'}
              </Text>
            </View>
          </View>
          {profile?.bio ? (
            <Text variant="caption" color={t.colors.textSecondary} style={{ marginTop: 12 }}>
              {profile.bio}
            </Text>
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

        <SectionLabel>{tr('settings.sectionPrivacy')}</SectionLabel>
        <Group>
          <SettingsRow
            icon="travel-explore"
            label={tr('settings.discoverable')}
            detail={profile?.is_discoverable ? tr('settings.discoverableDetailOn') : tr('settings.discoverableDetailOff')}
            last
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
        </Group>
        <Text variant="micro" color={t.colors.textTertiary} style={{ marginTop: 8, lineHeight: 16 }}>
          {tr('settings.discoverableHelper')}
        </Text>

        <SectionLabel>{tr('settings.sectionAppearance')}</SectionLabel>
        <View
          style={{
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            borderRadius: 10,
            backgroundColor: t.colors.surfaceSunk,
            borderWidth: 1,
            borderColor: t.colors.hairline,
          }}
        >
          {MODES.map((m) => {
            const active = mode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMode(m.key)}
                accessibilityRole="radio"
                accessibilityLabel={tr('settings.appearanceA11y', { label: tr(m.labelKey) })}
                accessibilityState={{ selected: active }}
                haptic="selection"
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: 6,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  backgroundColor: active ? t.colors.surface : 'transparent',
                  borderWidth: active ? 1 : 0,
                  borderColor: t.colors.hairline,
                }}
              >
                <MaterialIcons
                  name={m.icon}
                  size={18}
                  color={active ? t.colors.accent : t.colors.textTertiary}
                />
                <Text
                  variant="micro"
                  color={active ? t.colors.accent : t.colors.textTertiary}
                  style={{ letterSpacing: 0.2 }}
                >
                  {tr(m.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>

<SectionLabel>{tr('settings.sectionLanguage')}</SectionLabel>
        <View
          style={{
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            borderRadius: 10,
            backgroundColor: t.colors.surfaceSunk,
            borderWidth: 1,
            borderColor: t.colors.hairline,
          }}
        >
          {LANGUAGES.map((l) => {
            const active = language === l.key;
            return (
              <Pressable
                key={l.key}
                onPress={() => setLanguage(l.key)}
                accessibilityRole="radio"
                accessibilityLabel={tr(l.labelKey)}
                accessibilityState={{ selected: active }}
                haptic="selection"
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: 6,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? t.colors.surface : 'transparent',
                  borderWidth: active ? 1 : 0,
                  borderColor: t.colors.hairline,
                }}
              >
                <Text
                  variant="micro"
                  color={active ? t.colors.accent : t.colors.textTertiary}
                  style={{ letterSpacing: 0.2 }}
                >
                  {tr(l.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>

<SectionLabel>{tr('settings.sectionAbout')}</SectionLabel>
        <Group>
          <SettingsRow icon="info-outline" label={tr('settings.version')} detail={version} />
          <SettingsRow icon="favorite-border" label={tr('settings.madeForPigeonPost')} last />
        </Group>

        <View style={{ marginTop: 30 }}>
          <Button label={tr('settings.signOut')} variant="danger" icon="logout" full onPress={confirmSignOut} />
        </View>
      </ScrollView>
    </Screen>
  );
}
