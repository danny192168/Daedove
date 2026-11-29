import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Text } from '@/ui/Text';
import { Hairline } from '@/ui/Hairline';
import { Pressable } from '@/ui/Pressable';
import { supabase } from '@/lib/supabase';

const TABS = [
  { name: 'chats', labelKey: 'common.chats', icon: 'chat-bubble-outline', activeIcon: 'chat-bubble' },
  { name: 'people', labelKey: 'common.people', icon: 'people-outline', activeIcon: 'people' },
  { name: 'settings', labelKey: 'common.settings', icon: 'settings', activeIcon: 'settings' },
] as const;

export default function AppLayout() {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) router.replace('/');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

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
            <View style={{ flexDirection: 'row', height: 60, alignItems: 'center' }}>
              {state.routes.map((route, i) => {
                const focused = state.index === i;
                const tab = TABS.find((x) => route.name.split('/')[0] === x.name);
                if (!tab) return null;
                return (
                  <Pressable
                    key={route.key}
                    accessibilityRole="tab"
                    accessibilityLabel={tr(tab.labelKey)}
                    accessibilityState={focused ? { selected: true } : {}}
                    onPress={() => navigateToTab(route.key)}
                    haptic="selection"
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 44 }}
                  >
                    <MaterialIcons
                      name={focused ? tab.activeIcon : tab.icon}
                      size={23}
                      color={focused ? t.colors.accent : t.colors.textTertiary}
                    />
                    <Text
                      variant="micro"
                      color={focused ? t.colors.accent : t.colors.textTertiary}
                      style={{ letterSpacing: 0.2 }}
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
