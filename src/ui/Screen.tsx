import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';

export function Screen({ children, style, padded = true }: {
  children: React.ReactNode; style?: any; padded?: boolean;
}) {
  const t = useTheme();
  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: t.colors.bg }]}>
      <StatusBar barStyle={t.mode === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={[{ flex: 1, paddingHorizontal: padded ? 20 : 0 }, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}