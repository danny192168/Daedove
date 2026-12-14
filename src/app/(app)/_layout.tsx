import React, { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { Tabs, router, usePathname } from 'expo-router';
import { TabCapsule } from '@/ui/TabCapsule';
import { TabRail } from '@/ui/TabRail';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { supabase } from '@/lib/supabase';
import { setCachedUserId } from '@/lib/session';
import { startPresence } from '@/lib/presence';
import { registerPushToken } from '@/lib/notifications';
import { useUnreadStore } from '@/lib/unread';
import { useChatThread, chatThreadKey } from '@/lib/chatThread';
import { RAIL_WIDTH, useWideLayout } from '@/lib/layout';

const TABS: { name: string; labelKey: 'common.chats' | 'common.people' | 'common.settings' }[] = [
  { name: 'chats', labelKey: 'common.chats' },
  { name: 'people', labelKey: 'common.people' },
  { name: 'settings', labelKey: 'common.settings' },
];

const ICON_BY_NAME = { chats: 'chat', people: 'people', settings: 'settings' } as const;

export default function AppLayout() {
  const { t: tr } = useLanguage();
  const t = useTheme();
  const wide = useWideLayout();
  const unread = useUnreadStore((s) => s.total);
  const dismissedKey = useChatThread((s) => s.dismissedKey);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) {
        setCachedUserId(null);
        router.replace('/');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Presence: publish ourselves while the app is foregrounded, if opted in.
  useEffect(() => startPresence(), []);

  // Push: ask once, then keep this device's Expo token in `push_tokens`.
  // The retry timer covers a cold start where the session is still restoring.
  useEffect(() => {
    void registerPushToken();
    const retry = setTimeout(() => void registerPushToken(), 4000);
    return () => clearTimeout(retry);
  }, []);

  // Android hardware back walks the app instead of closing it. A conversation
  // consumes the press itself (its handler is registered by the child, so it
  // runs after this one), and another tab returns to chats. Only the chats
  // list — the app's home — lets Android exit, and screens pushed over the tabs
  // (the profile editor) are left to React Navigation so the stack pops.
  const pathname = usePathname();
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pathname.startsWith('/chats')) return false;
      if (pathname.startsWith('/people') || pathname.startsWith('/settings')) {
        router.navigate('/(app)/chats');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pathname]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        // Each scene paints its own paper background, so the area revealed
        // mid-slide is never the navigator's default near-white.
        sceneStyle: {
          backgroundColor: t.colors.bg,
          // The desktop rail overlays the window edge, so every scene keeps
          // its content clear of it.
          paddingLeft: wide ? RAIL_WIDTH : 0,
        },
      }}
      tabBar={({ state, navigateToTab }) => {
        const active = state.routes[state.index];

        const tabs = state.routes
          .map((route) => {
            const name = route.name.split('/')[0];
            const match = TABS.find((x) => x.name === name);
            if (!match) return null;
            return {
              key: route.key,
              routeKey: route.key,
              name: match.name,
              label: tr(match.labelKey),
              icon: ICON_BY_NAME[match.name as keyof typeof ICON_BY_NAME],
              badge: match.name === 'chats' ? unread : 0,
            };
          })
          .filter(Boolean) as { key: string; routeKey: string; name: string; label: string; icon: 'chat' | 'people' | 'settings'; badge: number }[];

        const railTabs = tabs.map(({ name, label, icon, badge }) => ({ key: name, label, icon, badge }));
        const activeKey = active ? active.name.split('/')[0] : undefined;
        const select = (key: string) => {
          const target = tabs.find((x) => x.name === key);
          if (target) navigateToTab(target.routeKey);
        };

        // Desktop: the rail is always present, because a thread sits beside the
        // list rather than replacing it.
        if (wide) {
          return <TabRail tabs={railTabs} activeKey={activeKey} onSelect={select} />;
        }

        // A conversation owns the whole screen: no capsule under the composer.
        // The key is read from the route, so it disappears in the same frame
        // the thread paints, before any effect could run.
        const threadKey = chatThreadKey(active?.params as { id?: string; t?: string } | undefined);
        if (threadKey && threadKey !== dismissedKey) return null;

        return <TabCapsule tabs={railTabs} activeKey={activeKey} onSelect={select} />;
      }}
    >
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="people" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}