import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Text } from '@/ui/Text';
import { Icon, type IconName } from '@/ui/Icon';
import { Hairline } from '@/ui/Hairline';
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
        // A conversation owns the whole screen: no tab bar under the composer.
        const active = state.routes[state.index];
        if ((active?.params as any)?.id) return null;

        return (
          <View style={{ backgroundColor: t.colors.bg, paddingBottom: insets.bottom }}>
            <Hairline />
            <View style={{ flexDirection: 'row', height: 64, alignItems: 'center' }}>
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
                      gap: 4,
                      minHeight: 44,
                    }}
                  >
                    {/* Material 3 active indicator. */}
                    <View
                      style={{
                        width: 64,
                        height: 32,
                        borderRadius: 999,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: focused ? t.colors.accentTint : 'transparent',
                      }}
                    >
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
                            top: -4,
                            right: 2,
                            minWidth: 18,
                            height: 18,
                            borderRadius: 9,
                            paddingHorizontal: 5,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: t.colors.gold,
                            borderWidth: 1.5,
                            borderColor: t.colors.bg,
                          }}
                        >
                          <Text
                            variant="micro"
                            color={t.colors.onGold}
                            mono
                            style={{ fontSize: 10, lineHeight: 13 }}
                          >
                            {unread > 99 ? '99+' : unread}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text
                      variant="caption"
                      color={focused ? t.colors.accentStrong : t.colors.textSecondary}
                    >
                      {tr(tab.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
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
