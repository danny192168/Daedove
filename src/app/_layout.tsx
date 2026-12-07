import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from '@/design/theme';
import { LanguageProvider } from '@/i18n/language';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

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
              <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
            </QueryClientProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}