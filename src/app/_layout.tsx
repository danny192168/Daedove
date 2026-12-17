import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Stack, DefaultTheme, DarkTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, useTheme } from '@/design/theme';
import { LanguageProvider } from '@/i18n/language';
import { observeNotificationResponses } from '@/lib/notifications';
import { installWebFocusRing } from '@/lib/webFocus';
import { UpdateBanner } from '@/ui/UpdateBanner';
// Teaches the browser build what `Alert.alert` means; must load before any
// screen can raise one.
import '@/lib/webDialogs';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

/**
 * Navigator chrome painted in the app's own paper colour.
 *
 * Without this the navigators fall back to React Navigation's default theme,
 * whose `background` is near-white — visible as a flash in the gap while a tab
 * scene slides in.
 */
function AppNavigator() {
  const t = useTheme();
  // Taps on a push notification open the conversation they carry — including
  // the tap that cold-started the app.
  useEffect(() => observeNotificationResponses(), []);
  // Replaces the browser's blue focus ring with the app's own accent, and only
  // for keyboard focus. No-op on native.
  useEffect(() => installWebFocusRing(t.colors.accentStrong), [t.colors.accentStrong]);
  const navTheme = useMemo(() => {
    const base = t.mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: t.colors.accentStrong,
        background: t.colors.bg,
        card: t.colors.bg,
        border: t.colors.hairline,
        text: t.colors.text,
      },
    };
  }, [t]);

  return (
    <NavigationThemeProvider value={navTheme}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          {/* Pushed over the tabs so opening/closing the editor never swaps
              navigators (no blank frame). Deliberately unanimated: the editor is
              a utility, not a place you travel to. */}
          <Stack.Screen
            name="profile"
            options={{
              animation: 'none',
              // The editor guards its own dismissals (unsaved changes), so the
              // iOS swipe gesture must not pop it behind that prompt's back.
              gestureEnabled: false,
            }}
          />
        </Stack>
        <UpdateBanner />
      </View>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    Outfit: require('../../assets/fonts/Outfit-400Regular.ttf'),
    'Outfit-Medium': require('../../assets/fonts/Outfit-500Medium.ttf'),
    'Outfit-SemiBold': require('../../assets/fonts/Outfit-600SemiBold.ttf'),
    Pretendard: require('../../assets/fonts/Pretendard-Regular.otf'),
    'Pretendard-SemiBold': require('../../assets/fonts/Pretendard-SemiBold.otf'),
    CommitMono: require('../../assets/fonts/CommitMono-Regular.ttf'),
    'CommitMono-Bold': require('../../assets/fonts/CommitMono-Bold.ttf'),
    Excon: require('../../assets/fonts/Excon-400.ttf'),
    'Excon-Medium': require('../../assets/fonts/Excon-500.ttf'),
    'Excon-Bold': require('../../assets/fonts/Excon-700.ttf'),
  });

  useEffect(() => {
    if (fontError) console.error('FONT LOAD ERROR:', fontError);
    if (loaded) SplashScreen.hideAsync();
  }, [loaded, fontError]);

  if (fontError) {
    return null;
  }
  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <QueryClientProvider client={queryClient}>
              <AppNavigator />
            </QueryClientProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}