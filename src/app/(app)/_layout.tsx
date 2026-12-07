import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Text } from '@/ui/Text';
import { Icon, type IconName } from '@/ui/Icon';
import { Pressable } from '@/ui/Pressable';
import { supabase } from '@/lib/supabase';
import { startPresence } from '@/lib/presence';
import { useUnreadStore } from '@/lib/unread';

const TABS: { name: string; labelKey: 'common.chats' | 'common.people' | 'common.settings'; icon: IconName }[] = [
  { name: 'chats', labelKey: 'common.chats', icon: 'chat' },
  { name: 'people', labelKey: 'common.people', icon: 'people' },
  { name: 'settings', labelKey: 'common.settings', icon: 'settings' },
];

export default function AppLayout() {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const unread = useUnreadStore((s) => s.total);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) router.replace('/');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Presence: publish ourselves while the app is foregrounded, if opted in.
  useEffect(() => startPresence(), []);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => {
        // A conversation owns the whole screen: no capsule under the composer.
        const active = state.routes[state.index];
        if ((active?.params as any)?.id) return null;

        // Floating capsule — a long translucent pill above the safe area,
        // Telegram-style. Absolute so tab screens can scroll underneath it;
        // they reserve TABBAR_FLOAT + insets.bottom of bottom padding.
        return (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: insets.bottom + 10,
            }}
          >
            <View
              style={{
                height: 58,
                borderRadius: 999,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: t.mode === 'dark' ? 'rgba(244,240,230,0.18)' : 'rgba(27,26,24,0.10)',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 6 },
                shadowRadius: 16,
                shadowOpacity: t.mode === 'dark' ? 0.35 : 0.12,
                elevation: t.mode === 'dark' ? 14 : 8,
              }}
            >
              <BlurView
                intensity={t.mode === 'dark' ? 90 : 80}
                tint={t.mode === 'dark' ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
              />
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    // A raised glass surface distinct from the page behind it:
                    // white glass over bone paper, the lifted sunk step over night.
                    backgroundColor: t.mode === 'dark' ? 'rgba(46,43,37,0.92)' : 'rgba(255,255,255,0.88)',
                  },
                ]}
              />
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                {state.routes.map((route, i) => {
                  const focused = state.index === i;
                  const tab = TABS.find((x) => route.name.split('/')[0] === x.name);
                  if (!tab) return null;
                  const showBadge = tab.name === 'chats' && unread > 0;
                  return (
                    <Pressable
                      key={route.key}
                      accessibilityRole="tab"
                      accessibilityLabel={
                        showBadge ? tr('chats.unreadA11y', { name: tr(tab.labelKey), count: unread }) : tr(tab.labelKey)
                      }
                      accessibilityState={focused ? { selected: true } : {}}
                      onPress={() => navigateToTab(route.key)}
                      haptic="selection"
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 44,
                      }}
                    >
                      {/* Active indicator: a small pill of accent tint behind the icon. */}
                      <View
                        style={{
                          width: 48,
                          height: 32,
                          borderRadius: 999,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: focused ? t.colors.accentTint : 'transparent',
                        }}
                      >
                        <View style={{ position: 'relative' }}>
                          <Icon
                            name={tab.icon}
                            size={22}
                            active={focused}
                            color={focused ? t.colors.accentStrong : t.colors.textSecondary}
                          />
                          {showBadge ? (
                            <View
                              style={{
                                position: 'absolute',
                                top: -7,
                                right: -11,
                                minWidth: 17,
                                height: 17,
                                borderRadius: 8.5,
                                paddingHorizontal: 4,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: t.colors.accentStrong,
                              }}
                            >
                              <Text
                                variant="micro"
                                color={t.colors.onAccent}
                                mono
                                style={{ fontSize: 9.5, lineHeight: 12 }}
                              >
                                {unread > 99 ? '99+' : unread}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        );
      }}
    >
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="people" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
