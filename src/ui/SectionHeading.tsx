import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '@/design/theme';

type Props = {
  title: string;
  /** Right-aligned metadata in mono — a count, a timestamp. */
  meta?: string;
  /** Space above the rule. */
  top?: number;
  /** Space between the heading and the controls it labels. */
  bottom?: number;
};

/**
 * A section divider, not a kicker.
 *
 * The web separates sections with a hairline rule and lets the heading carry
 * its own weight — no uppercase eyebrow above it. This mirrors that: a rule
 * across the full measure, then a 17px semibold title.
 */
export function SectionHeading({ title, meta, top = 0, bottom = 0 }: Props) {
  const t = useTheme();
  return (
    <View style={{ marginTop: top, marginBottom: bottom }}>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: t.colors.hairline,
          marginBottom: 12,
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Text variant="title">{title}</Text>
        {meta ? (
          <Text variant="micro" color={t.colors.textTertiary} mono>
            {meta}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
