import React from 'react';
import { ActivityIndicator } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';
import { Box } from './Box';
import { Text } from './Text';
import { useTheme } from '@/design/theme';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  icon?: IconName;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  full,
  icon,
}: Props) {
  const t = useTheme();
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const bg = isPrimary ? t.colors.accentStrong : 'transparent';
  const fg = isPrimary ? t.colors.onAccent : (isDanger ? t.colors.danger : t.colors.text);
  // btn-ghost carries a hairline edge (DESIGN.md); danger keeps its hue so it never reads as ink.
  const border = isPrimary ? undefined : (isDanger ? t.colors.danger : t.colors.hairline);

  return (
    <Pressable
      haptic="light"
      disabled={disabled || loading}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!(disabled || loading) }}
      style={{ alignSelf: full ? 'stretch' : 'auto' }}
    >
      {({ pressed }) => (
        <Box
          px="xl"
          py="md"
          radius="pill"
          bg={bg}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderWidth: border ? 1 : 0,
            borderColor: border,
            opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
            minHeight: 48,
          }}
        >
          {loading ? (
            <ActivityIndicator color={fg} />
          ) : (
            <>
              {icon ? <Icon name={icon} size={19} color={fg} /> : null}
              <Text variant="bodyStrong" color={fg}>{label}</Text>
            </>
          )}
        </Box>
      )}
    </Pressable>
  );
}
