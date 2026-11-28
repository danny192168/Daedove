import React from 'react';
import { ActivityIndicator } from 'react-native';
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
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, full }: Props) {
  const t = useTheme();
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const bg = isPrimary ? t.colors.accent : 'transparent';
  const fg = isPrimary ? t.colors.onAccent : (isDanger ? t.colors.danger : t.colors.text);
  const border = isPrimary ? undefined : t.colors.hairline;
  return (
    <Pressable
      haptic="light"
      disabled={disabled || loading}
      onPress={onPress}
      style={{ alignSelf: full ? 'stretch' : 'auto' }}
    >
      <Box
        px="xl" py="md"
        radius="md"
        bg={bg}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
          borderWidth: border ? 1 : 0, borderColor: border, opacity: disabled ? 0.5 : 1,
          minHeight: 44,
        }}
      >
        {loading ? <ActivityIndicator color={fg} /> : <Text variant="bodyStrong" color={fg}>{label}</Text>}
      </Box>
    </Pressable>
  );
}