import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/design/theme';
import { space, radius } from '@/design/tokens';

type Space = keyof typeof space;
type Radius = keyof typeof radius;

type Props = React.ComponentProps<typeof View> & {
  p?: Space; px?: Space; py?: Space; pt?: Space; pb?: Space; pl?: Space; pr?: Space;
  m?: Space; mx?: Space; my?: Space;
  gap?: Space;
  radius?: Radius;
  bg?: string;
  hairline?: boolean;
};

export function Box({
  p, px, py, pt, pb, pl, pr, m, mx, my, gap, radius: r, bg, hairline, style, ...rest
}: Props) {
  const t = useTheme();
  const s = (k?: Space) => (k ? space[k] : undefined);
  const styleObj = {
    padding: s(p), paddingHorizontal: s(px), paddingVertical: s(py),
    paddingTop: s(pt), paddingBottom: s(pb), paddingLeft: s(pl), paddingRight: s(pr),
    margin: s(m), marginHorizontal: s(mx), marginVertical: s(my),
    gap: s(gap), borderRadius: r ? radius[r] : undefined,
    backgroundColor: bg && bg in t.colors ? (t.colors as any)[bg] : bg,
    borderWidth: hairline ? StyleSheet.hairlineWidth : undefined,
    borderColor: hairline ? t.colors.hairline : undefined,
  };
  return <View style={[styleObj, style]} {...rest} />;
}