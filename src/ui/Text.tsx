import React from 'react';
import { Text as RNText } from 'react-native';
import { useTheme } from '@/design/theme';
import { type as typeTokens } from '@/design/tokens';

export type TextVariant = 'micro' | 'caption' | 'body' | 'bodyStrong' | 'title' | 'heading' | 'display' | 'hero';

type Props = React.ComponentProps<typeof RNText> & {
  variant?: TextVariant;
  color?: string;
  mono?: boolean;
};

export function Text({ variant = 'body', color, style, ...rest }: Props) {
  const t = useTheme();
  const token = typeTokens[variant];
  const resolved = color && color in t.colors ? (t.colors as any)[color] : (color ?? t.colors.text);
  return (
    <RNText
      maxFontSizeMultiplier={1.3}
      style={[token, { color: resolved }, style]}
      {...rest}
    />
  );
}