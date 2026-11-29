import React from 'react';
import { View } from 'react-native';
import { Pressable } from './Pressable';
import { Text } from './Text';
import { useTheme } from '@/design/theme';

type Props = {
  avatar?: React.ReactNode;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  preview?: string | null;
  trailing?: React.ReactNode;
  onPress?: () => void;
  inset?: number;
  accessibilityLabel?: string;
};

export function ListRow({
  avatar,
  title,
  subtitle,
  meta,
  preview,
  trailing,
  onPress,
  inset = 78,
  accessibilityLabel,
}: Props) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? title}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          paddingVertical: 12,
          paddingHorizontal: 20,
          minHeight: 64,
        }}
      >
        {avatar}
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Text>
            <View style={{ flex: 1 }} />
            {meta ? <Text variant="micro" color={t.colors.textTertiary} mono>{meta}</Text> : null}
          </View>
          {subtitle ? (
            <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1} style={{ marginTop: 1 }}>
              {subtitle}
            </Text>
          ) : null}
          {preview ? (
            <Text
              variant="body"
              color={t.colors.textSecondary}
              numberOfLines={1}
              style={{ marginTop: 3 }}
            >
              {preview}
            </Text>
          ) : null}
        </View>
        {trailing ? <View style={{ marginLeft: 2 }}>{trailing}</View> : null}
      </View>
      <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: inset }} />
    </Pressable>
  );
}
