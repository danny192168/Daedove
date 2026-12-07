import React, { useId } from 'react';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { BEAK, BODY, EYE, FILL, VIEWBOX, WING, placement } from '../../brand/dove.mjs';
import { useTheme } from '@/design/theme';

type Props = {
  /** Rendered square, in points. */
  size?: number;
  /** Override how much of the square the bird occupies. */
  fill?: number;
  /** Bird colour. Defaults to the current ink. */
  color?: string;
  /** Beak colour. Defaults to the accent fill. */
  beakColor?: string;
  /** Accessible label. Omit to render as decoration. */
  title?: string;
};

/**
 * The Daedove dove, drawn from the same geometry as the launcher icon and the
 * website mark (`brand/dove.mjs`). Below 64pt the bird fills more of its box so
 * it still reads at 20–32pt; at hero size it gets the splash's air.
 */
export function DoveMark({ size = 32, fill, color, beakColor, title }: Props) {
  const t = useTheme();
  const raw = useId();
  const maskId = `dove${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const { transform } = placement(fill ?? (size >= 64 ? FILL.splash : FILL.glyph), VIEWBOX);

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      accessibilityRole={title ? 'image' : undefined}
      accessibilityLabel={title}
      aria-hidden={title ? undefined : true}
    >
      <G transform={transform}>
        <Defs>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x={-2000} y={-2000} width={6144} height={6144}>
            <Rect x={-2000} y={-2000} width={6144} height={6144} fill="#fff" />
            <Circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#000" />
          </Mask>
        </Defs>
        <G mask={`url(#${maskId})`}>
          <Path d={BODY} fill={color ?? t.colors.text} />
          <Path d={WING} fill={color ?? t.colors.text} />
          <Path d={BEAK} fill={beakColor ?? t.colors.accent} />
        </G>
      </G>
    </Svg>
  );
}
