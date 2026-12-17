import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';
import { DoveMark } from './DoveMark';
import { useTheme } from '@/design/theme';

/** The full-colour seal on a sunk ground — empty states and first-run screens. */
export function DoveBadge({ size = 40 }: { size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size * 2,
        height: size * 2,
        borderRadius: size,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.colors.surfaceSunk,
      }}
    >
      <DoveMark size={size * 0.9} />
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
      <DoveBadge />
      <Text variant="heading" color={t.colors.text} style={{ marginTop: 20, textAlign: 'center' }}>
        {title}
      </Text>
      <Text variant="caption" color={t.colors.textSecondary} style={{ marginTop: 6, textAlign: 'center' }}>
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
