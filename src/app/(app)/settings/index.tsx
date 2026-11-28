import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { Avatar } from '@/ui/Avatar';
import { useTheme } from '@/design/theme';
import { useThemeStore } from '@/design/theme';
import { signOut } from '@/lib/auth';
import { getMyProfile, type Profile } from '@/lib/profile';

export default function Settings() {
  const t = useTheme();
  const setMode = useThemeStore((s) => s.setMode);
  const mode = useThemeStore((s) => s.mode);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    getMyProfile().then(setProfile).catch(() => {});
  }, []);

  return (
    <Screen>
      <Text variant="display">Settings</Text>

      {/* Profile card */}
      <Box style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar seed={profile?.avatar_seed ?? 'seed'} url={profile?.avatar_url} size={56} />
        <View style={{ flex: 1 }}>
          <Text variant="title">{profile?.display_name ?? '—'}</Text>
          <Text variant="caption" color={t.colors.textSecondary}>@{profile?.handle ?? '—'}</Text>
          {profile?.bio ? (
            <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 2 }}>{profile.bio}</Text>
          ) : null}
        </View>
      </Box>
      <Box style={{ marginTop: 12 }}>
        <Button label="Edit profile" variant="ghost" full onPress={() => router.push('/(auth)/onboarding')} />
      </Box>

      {/* Appearance */}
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
