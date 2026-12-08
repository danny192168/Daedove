import React from 'react';
import { Text as RNText } from 'react-native';
import { useTheme } from '@/design/theme';
import {
  type as typeTokens,
  typeWeight,
  familyFor,
  hasHangul,
  displayFamily,
  isDisplayVariant,
} from '@/design/tokens';

export type TextVariant = keyof typeof typeTokens;

type Props = React.ComponentProps<typeof RNText> & {
  variant?: TextVariant;
  color?: string;
  mono?: boolean;
  /** Force the Korean face regardless of content — used by inputs. */
  korean?: boolean;
};

/** Flatten nested children so Hangul inside <Text> spans is still detected. */
function flatten(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flatten).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return flatten(node.props.children);
  }
  return '';
}

export function Text({
  variant = 'body',
  color,
  mono,
  korean: koreanProp,
  style,
  children,
  ...rest
}: Props) {
  const t = useTheme();
  const token = typeTokens[variant];
  const resolved =
    color && color in t.colors ? (t.colors as Record<string, string>)[color] : color ?? t.colors.text;

  // Metadata stays mono. Display variants resolve to Excon (Pretendard for
  // Hangul); everything else swaps family per string, so Korean received
  // while the app is in English still renders in Pretendard.
  const korean = koreanProp || hasHangul(flatten(children));
  const fontFamily =
    variant === 'micro'
      ? token.fontFamily
      : isDisplayVariant(variant)
        ? displayFamily(variant, korean)
        : familyFor(typeWeight[variant], korean);

  return (
    <RNText
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[token, { color: resolved }, { fontFamily }, mono && { fontFamily: 'CommitMono' }, style]}
    >
      {children}
    </RNText>
  );
}
