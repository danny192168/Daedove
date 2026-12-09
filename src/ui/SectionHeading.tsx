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
  /**
   * `rule` is the section divider used by lists: hairline, then a 17px title.
   * `eyebrow` is the small mono label above a group of controls — no rule, so
   * settings read as one column instead of a stack of boxed sections.
   */
  variant?: 'rule' | 'eyebrow';
};

/**
 * A section label, not a kicker.
 *
 * Either a hairline rule with a 17px semibold title (lists), or the settings
 * eyebrow: 11px mono, uppercase, tertiary. Both carry no built-in bottom gap —
 * pass `bottom` so the label is not glued to the control beneath it.
 */
export function SectionHeading({ title, meta, top = 0, bottom = 0, variant = 'rule' }: Props) {
  const t = useTheme();

  if (variant === 'eyebrow') {
    return (
      <View
        style={{
          marginTop: top,
          marginBottom: bottom,
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Text
          variant="micro"
          color={t.colors.textTertiary}
          style={{ textTransform: 'uppercase', letterSpacing: 0.9 }}
        >
          {title}
        </Text>
        {meta ? (
          <Text variant="micro" color={t.colors.textTertiary} mono>
            {meta}
          </Text>
        ) : null}
      </View>
    );
  }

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
