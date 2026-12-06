import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { DoveMark } from '@/ui/EmptyState';
import { signInWithGoogle } from '@/lib/auth';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import type { TranslationKey } from '@/i18n/strings';

export default function SignIn() {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      router.replace('/');
    } catch (e: any) {
      // Auth helpers throw translation keys (e.g. 'auth.signInClosed') so the
      // copy stays localised; translate them instead of showing the raw key.
      const message = e?.message as string | undefined;
      setError(
        message?.startsWith('auth.')
          ? tr(message as TranslationKey)
          : message ?? tr('auth.signInFailed')
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 32 }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <DoveMark size={40} />
          <Text
            variant="micro"
            color={t.colors.textTertiary}
            style={{ marginTop: 28, letterSpacing: 2, textTransform: 'uppercase' }}
          >
            {tr('auth.eyebrow')}
          </Text>
          <Text variant="hero" style={{ marginTop: 10 }}>{tr('auth.title')}</Text>
          <Text
            variant="body"
            color={t.colors.textSecondary}
            style={{ marginTop: 10, textAlign: 'center', maxWidth: 280, lineHeight: 23 }}
          >
            {tr('auth.subtitle')}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              marginTop: 36,
            }}
          >
            <View style={{ width: 24, height: 1, backgroundColor: t.colors.hairline }} />
            <Text variant="micro" color={t.colors.textTertiary}>{tr('auth.oneAccountNoFeed')}</Text>
            <View style={{ width: 24, height: 1, backgroundColor: t.colors.hairline }} />
          </View>
        </View>

        <View>
          <Button
            label={tr('auth.continueGoogle')}
            icon="login"
            onPress={handleGoogle}
            loading={loading}
            full
          />
          {error ? (
            <Text variant="caption" color={t.colors.danger} style={{ marginTop: 14, textAlign: 'center' }}>
              {error}
            </Text>
          ) : null}
          <Text
            variant="micro"
            color={t.colors.textTertiary}
            style={{ marginTop: 20, textAlign: 'center', lineHeight: 16 }}
          >
            {tr('auth.terms')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}
