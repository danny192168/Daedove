import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/design/theme';

type Props = { vertical?: boolean; inset?: number };

export function Hairline({ vertical = false, inset = 0 }: Props) {
  const t = useTheme();
  return (
    <View
      style={[
        vertical
          ? { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginHorizontal: inset }
          : { height: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginVertical: 0, marginLeft: inset },
        { backgroundColor: t.colors.hairline },
      ]}
    />
  );
}