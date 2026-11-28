import React, { useState } from 'react';
import { View, Text as RNText } from 'react-native';
import { Screen } from '@/ui/Screen';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { Avatar } from '@/ui/Avatar';
import { redirectUri, signInWithGoogle } from '@/lib/auth';
import { useTheme } from '@/design/theme';

export default function SignIn() {
  const t = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (e: any) {
      setError(e?.message ?? 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Box style={{ alignItems: 'center', marginBottom: 48 }}>
          <Avatar seed="daedove" size={72} />
          <Text variant="hero" style={{ marginTop: 24 }}>Daedove</Text>
          <Text variant="body" color={t.colors.textSecondary} style={{ marginTop: 8, textAlign: 'center' }}>
            A quiet place to talk.
          </Text>
        </Box>

        <Button label="Continue with Google" onPress={handleGoogle} loading={loading} full />

        {error ? (
          <Text variant="caption" color={t.colors.danger} style={{ marginTop: 16, textAlign: 'center' }}>
            {error}
          </Text>
        ) : null}

        <Text variant="micro" color={t.colors.textTertiary} style={{ marginTop: 32, textAlign: 'center' }}>
          By continuing you agree to our terms. Your data stays yours.
        </Text>

        <Text
          variant="micro"
          color={t.colors.textTertiary}
          selectable
          style={{ marginTop: 16, textAlign: 'center', opacity: 0.6 }}
        >
          {redirectUri}
        </Text>
      </View>
    </Screen>
  );
}