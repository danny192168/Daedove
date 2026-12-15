/**
 * The Daedove dove — one drawing, three consumers.
 *
 * Consumed by:
 *   - scripts/generate-brand.mjs  (app icon, adaptive layers, splash, favicon)
 *   - src/ui/DoveMark.tsx         (react-native-svg, in-app)
 *   - web/src/components/dove.tsx (inline SVG, site)
 *
 * The bird is a body swoosh plus a raised wing; the eye is punched out with a
 * mask so the glyph stays transparent and works on any background.
 *
 * Copied from `brand/dove.mjs` so the web build is self-contained under
 * `web/` (Vercel Root Directory). Keep this in sync with the original.
 */

export const VIEWBOX = 1024;

export const BODY =
  'M170 790 C240 776 310 742 372 686 C446 618 512 534 592 474 C652 428 716 400 780 392 C806 389 824 404 822 430 C819 458 796 476 770 482 C716 494 676 520 640 558 C598 602 566 656 522 700 C472 750 416 788 352 806 C300 820 250 812 214 792 Z';
export const WING =
  'M470 672 C470 528 506 392 574 284 C604 232 642 194 690 166 C676 270 656 364 632 452 C606 560 552 642 470 672 Z';
export const BEAK = 'M778 394 L872 414 L780 440 Z';

/** Punched-out eye, in viewBox units. */
export const EYE = { cx: 752, cy: 420, r: 12 };

/** Bird bounding box, used for optical centring rather than the 1024 square. */
export const BBOX = { x0: 170, y0: 158, x1: 880, y1: 820 };

/**
 * How much of its square the bird occupies. A splash mark needs air around it;
 * a 24px glyph needs to fill the box or it reads as a speck.
 */
export const FILL = {
  splash: 0.45,
  glyph: 0.68,
  tile: 0.62,
  adaptive: 0.58,
  monochrome: 0.55,
  compact: 0.7,
};

const CX = (BBOX.x0 + BBOX.x1) / 2;
const CY = (BBOX.y0 + BBOX.y1) / 2;
const BW = BBOX.x1 - BBOX.x0;
const BH = BBOX.y1 - BBOX.y0;

/**
 * Centre the bird in a square of `size`, occupying `fill` of the shorter axis.
 * Returns the transform to apply to the raw paths.
 */
export function placement(fill = FILL.glyph, size = VIEWBOX) {
  const scale = (fill * size) / Math.max(BW, BH);
  return {
    scale,
    x: size / 2 - scale * CX,
    y: size / 2 - scale * CY,
    transform: `translate(${round(size / 2 - scale * CX)} ${round(size / 2 - scale * CY)}) scale(${round(scale, 6)})`,
  };
}

function round(n, places = 2) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/**
 * String renderer used by the asset generator (sharp needs markup, not JSX).
 *
 * `eye: 'hole'` punches the eye out so the mark works on any background;
 * `eye: 'fill'` draws it in `eyeFill`, for raster tiles where a transparent
 * hole would show the tile colour through the head.
 */
export function birdSvg({
  fill = FILL.glyph,
  size = VIEWBOX,
  body = '#1B1A18',
  beak = '#C63624',
  eye = 'hole',
  eyeFill = null,
  maskId = 'dove-eye',
} = {}) {
  const { transform } = placement(fill, size);
  const mask =
    eye === 'hole'
      ? `<defs><mask id="${maskId}"><rect x="-2000" y="-2000" width="6144" height="6144" fill="#fff"/><circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#000"/></mask></defs>`
      : '';
  const eyeCircle =
    eye === 'hole' ? '' : `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${eyeFill ?? body}"/>`;
  return `<g transform="${transform}">${mask}<g${eye === 'hole' ? ` mask="url(#${maskId})"` : ''}><path d="${BODY}" fill="${body}"/><path d="${WING}" fill="${body}"/><path d="${BEAK}" fill="${beak}"/></g>${eyeCircle}</g>`;
}

/** Full square SVG document. */
export function doveSvg({ size = VIEWBOX, background = null, ...bird } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${
    background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''
  }${birdSvg({ size, ...bird })}</svg>`;
}

/** Brand colours used by the raster assets. */
export const COLORS = {
  ink: '#1B1A18',
  canvas: '#F4F0E6',
  accent: '#C63624',
};
