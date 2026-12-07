import type { ReactNode } from 'react';

export const VIEWBOX: number;
export const BODY: string;
export const WING: string;
export const BEAK: string;
export const EYE: { cx: number; cy: number; r: number };
export const BBOX: { x0: number; y0: number; x1: number; y1: number };
export const FILL: {
  splash: number;
  glyph: number;
  tile: number;
  adaptive: number;
  monochrome: number;
  compact: number;
};
export const COLORS: { ink: string; canvas: string; accent: string };

export function placement(
  fill?: number,
  size?: number
): { scale: number; x: number; y: number; transform: string };

export function birdSvg(options?: {
  fill?: number;
  size?: number;
  body?: string;
  beak?: string;
  eye?: 'hole' | 'fill';
  eyeFill?: string | null;
  maskId?: string;
}): string;

export function doveSvg(options?: {
  size?: number;
  background?: string | null;
  fill?: number;
  body?: string;
  beak?: string;
  eye?: 'hole' | 'fill';
  eyeFill?: string | null;
  maskId?: string;
}): string;

export type { ReactNode };
