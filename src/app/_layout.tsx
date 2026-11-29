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
    InstrumentSans: require('@expo-google-fonts/instrument-sans/400Regular/InstrumentSans_400Regular.ttf'),
    'InstrumentSans-Medium': require('@expo-google-fonts/instrument-sans/500Medium/InstrumentSans_500Medium.ttf'),
    'InstrumentSans-SemiBold': require('@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf'),
    InstrumentSerif: require('@expo-google-fonts/instrument-serif/400Regular/InstrumentSerif_400Regular.ttf'),
    'InstrumentSerif-Italic': require('@expo-google-fonts/instrument-serif/400Regular_Italic/InstrumentSerif_400Regular_Italic.ttf'),
    CommitMono: require('../../assets/fonts/CommitMono-Regular.ttf'),
    'CommitMono-Bold': require('../../assets/fonts/CommitMono-Bold.ttf'),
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