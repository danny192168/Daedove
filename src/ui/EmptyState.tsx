import React from 'react';
import { View } from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { Text } from './Text';
import { Button } from './Button';
import { useTheme } from '@/design/theme';

export function DoveMark({ size = 40 }: { size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size * 2,
        height: size * 2,
        borderRadius: size,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.colors.accentTint,
        borderWidth: 1,
        borderColor: t.colors.hairline,
      }}
    >
      <FontAwesome5 name="dove" size={size * 0.8} color={t.colors.accent} />
    </View>
  );
}

type Props = {
  title: string;
  caption: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, caption, actionLabel, onAction }: Props) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 32, paddingTop: 64 }}>
      <DoveMark />
      <Text variant="heading" color={t.colors.textSecondary} style={{ marginTop: 20, textAlign: 'center' }}>
        {title}
      </Text>
      <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6, textAlign: 'center' }}>
        {caption}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: 20 }}>
          <Button label={actionLabel} variant="ghost" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
