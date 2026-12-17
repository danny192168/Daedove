export type LogoLayer = { fill: string; d: string };

export const VIEWBOX: number;
export const COLORS: {
  canvas: string;
  vermilion: string;
  bone: string;
  white: string;
  amber: string;
  charcoal: string;
};
export const LAYERS: readonly LogoLayer[];
export const BUBBLE_PATH: string;
export const BBOX: { x0: number; y0: number; x1: number; y1: number };
export const FILL: {
  glyph: number;
  tile: number;
  compact: number;
  adaptive: number;
  monochrome: number;
  notification: number;
  splash: number;
};

export function framedViewBox(fill?: number): string;

export function logoSvg(options?: {
  size?: number;
  fill?: number | null;
  background?: string | null;
}): string;

export function silhouetteSvg(options?: {
  size?: number;
  fill?: number;
  color?: string;
  background?: string | null;
}): string;
