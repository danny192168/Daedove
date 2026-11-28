import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { View, Pressable } from 'react-native';
import { useTheme } from '@/design/theme';
import { Text } from '@/ui/Text';
import { Hairline } from '@/ui/Hairline';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';

const TABS = [
  { name: 'chats', label: 'Chats' },
  { name: 'people', label: 'People' },
  { name: 'settings', label: 'Settings' },
];

export default function AppLayout() {
  const t = useTheme();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) router.replace('/');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <View style={{ backgroundColor: t.colors.bg }}>
          <Hairline />
          <View style={{ flexDirection: 'row', height: 56, alignItems: 'center' }}>
            {state.routes.map((route, i) => {
              const focused = state.index === i;
              const tab = TABS.find((x) => route.name.split('/')[0] === x.name);
              if (!tab) return null;
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityState={focused ? { selected: true } : {}}
                  onPress={() => navigateToTab(route.key)}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
                >
                  <Text
                    variant="caption"
                    color={focused ? t.colors.text : t.colors.textTertiary}
                    style={{ fontFamily: focused ? 'InstrumentSans-SemiBold' : 'InstrumentSans' }}
                  >
                    {tab.label}
                  </Text>
                  {focused ? (
                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.colors.accent, marginTop: 2 }} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    >
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="people" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}