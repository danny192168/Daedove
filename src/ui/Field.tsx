import React, { useState } from 'react';
import { View, TextInput, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { useTheme } from '@/design/theme';
import { familyFor, hasHangul } from '@/design/tokens';

type Props = TextInputProps & {
  label?: string;
  icon?: IconName;
  error?: string | null;
  helper?: string | null;
  trailing?: React.ReactNode;
};

export function Field({
  label,
  icon,
  error,
  helper,
  trailing,
  style,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? t.colors.danger : focused ? t.colors.accent : t.colors.border;
  const korean = hasHangul(typeof rest.value === 'string' ? rest.value : '');

  return (
    <View>
      {label ? (
        <Text variant="caption" color={t.colors.textSecondary} style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: 48,
          paddingHorizontal: 12,
          borderRadius: 10,
          // Borderless at rest — the fill carries the control; only focus or
          // error draws an edge, so screens never read as grids of boxes.
          borderWidth: focused || error ? 1 : 0,
          borderColor,
          backgroundColor: t.colors.surface,
        }}
      >
        {icon ? <Icon name={icon} size={19} color={focused ? t.colors.accent : t.colors.textTertiary} /> : null}
        <TextInput
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          placeholderTextColor={t.colors.textTertiary}
          maxFontSizeMultiplier={1.3}
          style={[
            {
              flex: 1,
              paddingVertical: 10,
              color: t.colors.text,
              fontSize: 15,
              lineHeight: 22,
              fontFamily: familyFor('regular', korean),
            },
            style,
          ]}
          {...rest}
        />
        {trailing}
      </View>
      {error ? (
        <Text variant="caption" color={t.colors.danger} style={{ marginTop: 6 }}>{error}</Text>
      ) : helper ? (
        <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6 }}>{helper}</Text>
      ) : null}
    </View>
  );
}
