import React, { useMemo } from 'react';
import { Stack, DefaultTheme, DarkTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { ThemeProvider, useTheme } from '@/design/theme';

/**
 * Keeps the auth stack painted in the app's own paper colour so navigating
 * to/from onboarding (e.g. "Edit profile" from settings) never flashes the
 * navigator's default near-white background.
 */
function AuthNavigator() {
  const t = useTheme();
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
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
    </NavigationThemeProvider>
  );
}

export default function AuthLayout() {
  return (
    <ThemeProvider>
      <AuthNavigator />
    </ThemeProvider>
  );
}
