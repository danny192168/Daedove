import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { useTheme } from '@/design/theme';

type Props = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  leftAction?: React.ReactNode;
  compact?: boolean;
};

export function ScreenHeader({ title, subtitle, action, leftAction, compact = false }: Props) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingTop: compact ? 4 : 8,
        paddingBottom: compact ? 8 : 14,
      }}
    >
      {leftAction}
      <View style={{ flex: 1 }}>
        <Text variant={compact ? 'heading' : 'display'}>{title}</Text>
        {subtitle ? (
          <Text variant="caption" color={t.colors.textSecondary} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}
