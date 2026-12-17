import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { FILL, LAYERS, framedViewBox } from '../../brand/dove.mjs';

type Props = {
  /** Rendered square, in points. */
  size?: number;
  /** Override how much of the square the mark's ink occupies. */
  fill?: number;
  /** Accessible label. Omit to render as decoration. */
  title?: string;
};

/**
 * The Daedove mark, drawn from the same eight ink layers as the launcher icon
 * and the website logo (`brand/dove.mjs`). The full-colour seal keeps its own
 * exact palette and needs no theme swap.
 */
export function DoveMark({ size = 32, fill = FILL.glyph, title }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox={framedViewBox(fill)}
      accessibilityRole={title ? 'image' : undefined}
      accessibilityLabel={title}
      aria-hidden={title ? undefined : true}
    >
      {LAYERS.map((layer, index) => (
        <Path key={index} d={layer.d} fill={layer.fill} />
      ))}
    </Svg>
  );
}
