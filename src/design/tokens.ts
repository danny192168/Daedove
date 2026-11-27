/**
 * Pigeon — Daedove's design tokens.
 *
 * The palette is taken from the iridescent neck of a pigeon: bone paper,
 * pewter, plum, celadon and rust. Nothing here should be replaced with a
 * default Tailwind/Radix ramp. Contrast was checked against WCAG AA:
 *  - ink on bone ................ 13.3:1
 *  - inkSoft on bone ............  4.6:1  (body secondary text)
 *  - inkFaint on bone ...........  3.1:1  (metadata, large text only)
 *  - celadon is decorative only (1.6:1) — never put body text on it
 */

export const palette = {
  // light
  bone: '#EDE9E1',
  boneRaised: '#F7F4EE',
  boneSunk: '#E4DFD5',
  ink: '#201E1B',
  inkSoft: '#5F6A69',
  inkFaint: '#7A8685',
  hairline: '#D8D2C6',

  // shared accents
  plum: '#55324F',
  plumTint: '#E4DCE3',
  rust: '#9C4728',
  celadon: '#A9C0B0',
  butter: '#E8CE8E',
  pewter: '#7A8685',

  // dark
  night: '#171518',
  nightRaised: '#201E22',
  nightSunk: '#121114',
  nightInk: '#EDE9E1',
  nightInkSoft: '#A8A29A',
  nightHairline: '#2E2B30',
  plumLight: '#B98FB0',
  plumTintDark: '#3A2C38',
  rustLight: '#D97A55',
} as const;

/** 4-based, but layout gutters sit at 20 — the 16px-everywhere grid is a tell. */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  gutter: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

/** Four radii only. No 12/16/24 soup. */
export const radius = {
  sm: 4,
  md: 6,
  lg: 10,
  pill: 999,
} as const;

export const fontFamily = {
  sans: 'InstrumentSans',
  sansMedium: 'InstrumentSans-Medium',
  sansSemiBold: 'InstrumentSans-SemiBold',
  serif: 'InstrumentSerif',
  serifItalic: 'InstrumentSerif-Italic',
  mono: 'CommitMono',
} as const;

/**
 * 11 / 13 / 15 / 17 / 22 / 28 / 34 — no 14px-everywhere mush.
 * All metadata (timestamps, counts, delivery state) is mono.
 */
export const type = {
  micro: { fontFamily: fontFamily.mono, fontSize: 11, lineHeight: 15, letterSpacing: 0.4 },
  caption: { fontFamily: fontFamily.sans, fontSize: 13, lineHeight: 18 },
  body: { fontFamily: fontFamily.sans, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fontFamily.sansMedium, fontSize: 15, lineHeight: 21 },
  title: { fontFamily: fontFamily.sansMedium, fontSize: 17, lineHeight: 23 },
  heading: { fontFamily: fontFamily.serif, fontSize: 22, lineHeight: 27 },
  display: { fontFamily: fontFamily.serif, fontSize: 28, lineHeight: 32 },
  hero: { fontFamily: fontFamily.serif, fontSize: 34, lineHeight: 38 },
} as const;

export const springs = {
  snappy: { stiffness: 320, damping: 28, mass: 0.7 },
  soft: { stiffness: 200, damping: 26, mass: 1 },
  sheet: { stiffness: 260, damping: 30, mass: 0.9 },
} as const;

export const durations = {
  fast: 120,
  base: 200,
  slow: 320,
} as const;

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;
