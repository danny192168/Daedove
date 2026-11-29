import React from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable } from './Pressable';
import { useTheme } from '@/design/theme';

type Props = {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  onPress?: () => void;
  label: string;
  size?: number;
  color?: string;
  active?: boolean;
  disabled?: boolean;
};

export function IconButton({
  icon,
  onPress,
  label,
  size = 22,
  color,
  active = false,
  disabled = false,
}: Props) {
  const t = useTheme();
  const box = 44;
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
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.colors.accentTint : 'transparent',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <MaterialIcons name={icon} size={size} color={color ?? (active ? t.colors.accent : t.colors.textSecondary)} />
    </Pressable>
  );
}
