import React, { useCallback, useState } from 'react';
import { View, Alert, ScrollView, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { Switch } from '@/ui/Switch';
import { Screen } from '@/ui/Screen';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { SectionHeading } from '@/ui/SectionHeading';
import { Text } from '@/ui/Text';
import { Icon, type IconName } from '@/ui/Icon';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Pill } from '@/ui/Pill';
import { Pressable } from '@/ui/Pressable';
import { SkeletonPulse } from '@/ui/Skeleton';
import { useTheme, useThemeStore, type Mode } from '@/design/theme';
import { TABBAR_FLOAT } from '@/design/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '@/i18n/language';
import { signOut } from '@/lib/auth';
import { getMyProfile, updateMyProfile, type Profile } from '@/lib/profile';
import { setPresenceEnabled } from '@/lib/presence';
import { disableWebPush, enableWebPush, getWebPushState, type WebPushState } from '@/lib/webPush';
import { supabase } from '@/lib/supabase';

const MODES: {
  key: Mode;
  labelKey: 'settings.system' | 'settings.light' | 'settings.dark';
}[] = [
  { key: 'system', labelKey: 'settings.system' },
  { key: 'light', labelKey: 'settings.light' },
  { key: 'dark', labelKey: 'settings.dark' },
];

const LANGUAGES: { key: 'en' | 'ko'; labelKey: 'settings.english' | 'settings.korean' }[] = [
  { key: 'en', labelKey: 'settings.english' },
  { key: 'ko', labelKey: 'settings.korean' },
];

/**
 * One row of a hairline group: muted icon, label, optional trailing control.
 * The rule under the row runs the full measure — the group is a column of
 * text, not a stack of cards.
 */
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
        gap: 12,
        minHeight: 52,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: t.colors.hairline,
      }}
    >
      <Icon name={icon} size={18} color={t.colors.textSecondary} />
      <Text variant="body" style={{ flex: 1 }} numberOfLines={2}>{label}</Text>
      {detail ? (
        <Text variant="micro" color={t.colors.textTertiary} mono numberOfLines={1}>{detail}</Text>
      ) : null}
      {trailing ?? (onPress ? <Icon name="chevronRight" size={16} color={t.colors.textTertiary} /> : null)}
    </View>
  );

  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

/** A hairline group: rows share one rule at the top and between each other. */
function Group({ children, style }: { children: React.ReactNode; style?: object }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: t.colors.hairline,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Segmented control — a sunken track with an ink thumb, no icons and no
 * accent. The choice is obvious from the fill, so the vermilion stays
 * available for the one real action on the screen.
 */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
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
        borderRadius: 10,
        backgroundColor: t.colors.surfaceSunk,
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
              height: 32,
              borderRadius: 6,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? t.colors.text : 'transparent',
            }}
          >
            <Text
              variant="caption"
              color={active ? t.colors.bg : t.colors.textSecondary}
              style={{ fontWeight: active ? '600' : '500' }}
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
  // Browser-only: the phone registers its push token automatically, a browser
  // has to ask, and only from a tap.
  const [pushState, setPushState] = useState<WebPushState>('unsupported');
  const [savingPush, setSavingPush] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getMyProfile().then(setProfile).catch(() => {});
      supabase.auth
        .getUser()
        .then(({ data }) => setShowOnline(data.user?.user_metadata?.show_online !== false))
        .catch(() => {});
      getWebPushState().then(setPushState).catch(() => {});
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

  async function toggleBrowserPush(value: boolean) {
    if (savingPush) return;
    setSavingPush(true);
    try {
      if (value) await enableWebPush();
      else await disableWebPush();
    } catch {
      Alert.alert(tr('settings.couldNotSave'), tr('settings.couldNotSaveBody'));
    } finally {
      // Re-read rather than assume: a blocked or dismissed permission prompt
      // leaves the subscription exactly where it was.
      setPushState(await getWebPushState());
      setSavingPush(false);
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
        <ScreenHeader title={tr('settings.title')} />

        {/* Identity — one flat card, so the screen reads as a page of rows
            rather than a hero above a form. */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 11,
            paddingHorizontal: 12,
            borderRadius: 10,
            backgroundColor: t.colors.surface,
          }}
        >
          {profile ? (
            <Avatar
              seed={profile.avatar_seed}
              url={profile.avatar_url}
              name={profile.display_name}
              size={52}
            />
          ) : (
            // The disc itself is the bone, so the avatar does not pop from a
            // bone to initials before the photo arrives.
            <SkeletonPulse width={52} height={52} radius={26} />
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            {profile ? (
              <Text variant="title" numberOfLines={1}>
                {profile.display_name}
              </Text>
            ) : (
              <SkeletonPulse width={132} height={16} radius={4} />
            )}
            {profile ? (
              <Text
                variant="caption"
                color={t.colors.textSecondary}
                mono
                numberOfLines={1}
                style={{ marginTop: 1 }}
              >
                @{profile.handle}
              </Text>
            ) : (
              <View style={{ marginTop: 6 }}>
                <SkeletonPulse width={84} height={11} radius={4} />
              </View>
            )}
          </View>
          <Pill label={tr('settings.editProfile')} onPress={() => router.push('/profile')} />
        </View>

        <SectionHeading
          variant="eyebrow"
          title={tr('settings.sectionPrivacy')}
          top={24}
          bottom={8}
        />
        <Group>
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
        </Group>
        <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 8 }}>
          {tr('settings.showOnlineStatusHelper')}
        </Text>

        {/* Browser notifications only exist in a browser: a phone registers its
            push token by itself, so there is nothing to toggle there. */}
        {pushState !== 'unsupported' && pushState !== 'unconfigured' ? (
          <>
            <SectionHeading
              variant="eyebrow"
              title={tr('settings.sectionNotifications')}
              top={24}
              bottom={8}
            />
            <Group>
              <Row
                icon="bell"
                label={tr('settings.browserNotifications')}
                last
                detail={
                  pushState === 'subscribed'
                    ? tr('settings.browserNotificationsOn')
                    : pushState === 'denied'
                      ? tr('settings.browserNotificationsBlocked')
                      : tr('settings.browserNotificationsOff')
                }
                trailing={
                  <Switch
                    value={pushState === 'subscribed'}
                    onValueChange={toggleBrowserPush}
                    disabled={pushState === 'denied' || savingPush}
                    trackColor={{ false: t.colors.hairline, true: t.colors.accent }}
                    thumbColor={t.colors.surface}
                    ios_backgroundColor={t.colors.hairline}
                    accessibilityLabel={tr('settings.browserNotificationsA11y')}
                  />
                }
              />
            </Group>
            <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 8 }}>
              {tr('settings.browserNotificationsHelper')}
            </Text>
          </>
        ) : null}

        <SectionHeading
          variant="eyebrow"
          title={tr('settings.sectionAppearance')}
          top={24}
          bottom={8}
        />
        <Segmented<Mode>
          label={tr('settings.sectionAppearance')}
          value={mode}
          onChange={setMode}
          options={MODES.map((m) => ({ key: m.key, label: tr(m.labelKey) }))}
        />

        <SectionHeading
          variant="eyebrow"
          title={tr('settings.sectionLanguage')}
          top={24}
          bottom={8}
        />
        <Segmented<'en' | 'ko'>
          label={tr('settings.sectionLanguage')}
          value={language}
          onChange={setLanguage}
          options={LANGUAGES.map((l) => ({ key: l.key, label: tr(l.labelKey) }))}
        />

        <SectionHeading
          variant="eyebrow"
          title={tr('settings.sectionAbout')}
          top={24}
          bottom={2}
        />
        <Group>
          <Row icon="info" label={tr('settings.version')} detail={version} last />
        </Group>

        <View style={{ marginTop: 28 }}>
          <Button label={tr('settings.signOut')} variant="danger" icon="logOut" full onPress={confirmSignOut} />
        </View>
      </ScrollView>
    </Screen>
  );
}
