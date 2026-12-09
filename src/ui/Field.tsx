import React, { useState } from 'react';
import { View, TextInput, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { SkeletonPulse } from './Skeleton';
import { useTheme } from '@/design/theme';
import { familyFor, hasHangul } from '@/design/tokens';

type Props = TextInputProps & {
  label?: string;
  icon?: IconName;
  error?: string | null;
  helper?: string | null;
  trailing?: React.ReactNode;
  /**
   * The value is still being fetched. The field keeps its exact shell and
   * label, and a bone sits where the text will land — so nothing about the
   * layout moves when the content arrives.
   */
  loading?: boolean;
  /**
   * `caption` is the quiet 13px label used in search fields. `eyebrow` is the
   * 11px mono uppercase label the profile form uses — metadata, not prose.
   */
  labelVariant?: 'caption' | 'eyebrow';
};

export function Field({
  label,
  icon,
  error,
  helper,
  trailing,
  loading = false,
  labelVariant = 'caption',
  style,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? t.colors.danger : focused ? t.colors.accent : t.colors.border;
  const korean = hasHangul(typeof rest.value === 'string' ? rest.value : '');
  // A multiline box is tall: centring the leading icon would float it in the
  // middle of the paragraph, so it sits on the first line instead.
  const multiline = !!rest.multiline;

  const box = {
    flexDirection: 'row' as const,
    alignItems: multiline ? ('flex-start' as const) : ('center' as const),
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 10,
    // Borderless at rest — the fill carries the control; only focus or
    // error draws an edge, so screens never read as grids of boxes.
    borderWidth: focused || error ? 1 : 0,
    borderColor,
    backgroundColor: t.colors.surface,
  };

  return (
    <View>
      {label ? (
        labelVariant === 'eyebrow' ? (
          <Text
            variant="micro"
            color={t.colors.textTertiary}
            style={{ marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.9 }}
          >
            {label}
          </Text>
        ) : (
          <Text variant="caption" color={t.colors.textSecondary} style={{ marginBottom: 6 }}>
            {label}
          </Text>
        )
      ) : null}
      {loading ? (
        <View style={[box, multiline && { paddingTop: 14, paddingBottom: 14 }]}>
          {icon ? <Icon name={icon} size={19} color={t.colors.textTertiary} /> : null}
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonPulse width="52%" height={14} radius={7} />
            {multiline ? <SkeletonPulse width="34%" height={14} radius={7} /> : null}
          </View>
        </View>
      ) : (
        <View style={box}>
          {icon ? (
            <View style={multiline ? { paddingTop: 12 } : undefined}>
              <Icon name={icon} size={19} color={focused ? t.colors.accent : t.colors.textTertiary} />
            </View>
          ) : null}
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
      )}
      {error ? (
        <Text variant="caption" color={t.colors.danger} style={{ marginTop: 6 }}>{error}</Text>
      ) : helper && !loading ? (
        <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6 }}>{helper}</Text>
      ) : null}
    </View>
  );
}
