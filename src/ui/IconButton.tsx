import React from 'react';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';
import { useTheme } from '@/design/theme';

type Props = {
  icon: IconName;
  onPress?: () => void;
  label: string;
  size?: number;
  color?: string;
  active?: boolean;
  disabled?: boolean;
  /** `surface` wraps the glyph in a filled disc — used for header actions. */
  variant?: 'plain' | 'surface';
};

export function IconButton({
  icon,
  onPress,
  label,
  size = 22,
  color,
  active = false,
  disabled = false,
  variant = 'plain',
}: Props) {
  const t = useTheme();
  const box = variant === 'surface' ? 40 : 48;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      style={{
        width: box,
        height: box,
        borderRadius: variant === 'surface' ? box / 2 : 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor:
          variant === 'surface'
            ? t.colors.surfaceSunk
            : active
              ? t.colors.accentTint
              : 'transparent',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Icon
        name={icon}
        size={size}
        active={active}
        color={color ?? (active ? t.colors.accent : t.colors.textSecondary)}
      />
    </Pressable>
  );
}
