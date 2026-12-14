import React, { useState } from 'react';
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
  /** Draw the hairline separator below this row. Parent decides grouping. */
  rule?: boolean;
  /** Left inset for the separator — aligns to the text column. */
  inset?: number;
  /** Unread emphasis: ink preview and accent timestamp. */
  emphasized?: boolean;
  /** Active conversation in the desktop list — a sunk fill, no extra colour. */
  selected?: boolean;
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
  rule = true,
  inset = 78,
  emphasized = false,
  selected = false,
  accessibilityLabel,
}: Props) {
  const t = useTheme();
  const [hovered, setHovered] = useState(false);

  // Desktop only: a row under the pointer lifts to the paper surface. The
  // active conversation keeps the sunk fill, so hover and selection never look
  // like the same state.
  const fill = selected ? t.colors.surfaceSunk : hovered ? t.colors.surface : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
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
          backgroundColor: fill,
        }}
      >
        {avatar}
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Text>
            <View style={{ flex: 1 }} />
            {meta ? (
              <Text
                variant="micro"
                color={emphasized ? t.colors.accent : t.colors.textTertiary}
                mono
              >
                {meta}
              </Text>
            ) : null}
          </View>
          {subtitle ? (
            <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1} style={{ marginTop: 1 }}>
              {subtitle}
            </Text>
          ) : null}
          {preview ? (
            <Text
              variant={emphasized ? 'bodyStrong' : 'body'}
              color={emphasized ? t.colors.text : t.colors.textSecondary}
              numberOfLines={1}
              style={{ marginTop: 3 }}
            >
              {preview}
            </Text>
          ) : null}
        </View>
        {trailing ? <View style={{ marginLeft: 2 }}>{trailing}</View> : null}
      </View>
      {rule ? (
        <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: inset }} />
      ) : null}
    </Pressable>
  );
}
