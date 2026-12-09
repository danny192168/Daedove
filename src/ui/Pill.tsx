import React from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';
import { Text } from './Text';
import { useTheme } from '@/design/theme';

type Props = {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
};

/**
 * A small outlined action — the shape the design uses for secondary choices
 * that sit beside a row: "Edit profile", "Upload photo", "Use default".
 *
 * 32 high with the pressable's own hit slop, so the visible pill stays light
 * while the touch target still clears 44. Reads as a control, not a footnote:
 * hairline edge on `surface`, never a bare text link.
 */
export function Pill({ label, icon, onPress, disabled }: Props) {
  const t = useTheme();

  const shell = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: t.colors.hairline,
    backgroundColor: t.colors.surface,
  };

  const content = (
    <>
      {icon ? <Icon name={icon} size={14} color={t.colors.textTertiary} /> : null}
      <Text variant="caption" color={t.colors.text} numberOfLines={1}>
        {label}
      </Text>
    </>
  );

  if (!onPress) {
    return <View style={shell}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      haptic="light"
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={{ ...shell, opacity: disabled ? 0.5 : 1 }}
    >
      {content}
    </Pressable>
  );
}
