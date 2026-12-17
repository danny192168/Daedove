import { FILL, LAYERS, framedViewBox } from "../lib/dove.mjs";

type DoveProps = {
  size?: number;
  className?: string;
  /** How much of the square the mark's ink occupies. Defaults to the inline glyph framing. */
  fill?: number;
  /** Accessible label. When omitted the mark is treated as decoration. */
  title?: string;
};

/**
 * The Daedove mark, drawn from the same eight ink layers as the launcher icon
 * and the in-app mark (`brand/dove.mjs`). The full-colour seal keeps its own
 * exact palette and needs no theme swap.
 */
export function Dove({ size = 32, className, fill = FILL.glyph, title }: DoveProps) {
  const viewBox = framedViewBox(fill);

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={viewBox}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {LAYERS.map((layer, index) => (
        <path key={index} d={layer.d} fill={layer.fill} />
      ))}
    </svg>
  );
}
