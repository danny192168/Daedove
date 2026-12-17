import React, { useMemo } from 'react';
import { Platform } from 'react-native';
import { useTheme } from '@/design/theme';
import { openExternal, splitLinks } from '@/lib/links';
import { Text, type TextVariant } from './Text';

type Props = {
  text: string;
  color?: string;
  variant?: TextVariant;
  selectable?: boolean;
  style?: React.ComponentProps<typeof Text>['style'];
};

/**
 * Message body with real links. Links open outside the app; in selection mode
 * they stop intercepting taps so the URL text itself can be selected/copied.
 */
export function LinkifiedText({ text, color, variant = 'body', selectable = false, style }: Props) {
  const t = useTheme();
  const parts = useMemo(() => splitLinks(text), [text]);
  const linkColor = color === t.colors.onAccent ? '#FFFFFF' : t.colors.info;

  return (
    <Text
      variant={variant}
      color={color}
      selectable={selectable}
      style={[
        selectable && Platform.OS === 'web' ? ({ userSelect: 'text', cursor: 'text' } as object) : null,
        style,
      ]}
    >
      {parts.map((part, index) =>
        part.type === 'url' ? (
          <Text
            key={`${index}-${part.href}`}
            variant={variant}
            color={linkColor}
            selectable={selectable}
            {...(selectable
              ? {}
              : {
                  onPress: () => void openExternal(part.href),
                  accessibilityRole: 'link' as const,
                  accessibilityLabel: part.href,
                })}
            style={{ textDecorationLine: 'underline', textDecorationColor: linkColor }}
          >
            {part.value}
          </Text>
        ) : (
          part.value
        )
      )}
    </Text>
  );
}
