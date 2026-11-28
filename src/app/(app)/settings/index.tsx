import React from 'react';
import { View } from 'react-native';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { useTheme } from '@/design/theme';
import { useThemeStore } from '@/design/theme';
import { signOut } from '@/lib/auth';

export default function Settings() {
  const t = useTheme();
  const setMode = useThemeStore((s) => s.setMode);
  const mode = useThemeStore((s) => s.mode);
  return (
    <Screen>
      <Text variant="display">Settings</Text>
      <Box style={{ marginTop: 24 }}>
        <Text variant="caption" color={t.colors.textTertiary} style={{ marginBottom: 8 }}>Appearance</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['system', 'light', 'dark'] as const).map((m) => (
            <View key={m} style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6,
              borderWidth: 1, borderColor: mode === m ? t.colors.accent : t.colors.hairline,
              backgroundColor: mode === m ? t.colors.accentTint : 'transparent',
            }}>
              <Text
                variant="caption"
                color={mode === m ? t.colors.accent : t.colors.text}
                onPress={() => setMode(m)}
              >
                {m}
              </Text>
            </View>
          ))}
        </View>
      </Box>
      <Box style={{ marginTop: 32 }}>
        <Button label="Sign out" variant="danger" full onPress={() => signOut()} />
      </Box>
    </Screen>
  );
}