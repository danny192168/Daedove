/**
 * Daedove design tokens — the "Dove" system.
 *
 * Evergreen ink on warm paper, a terracotta signal, and sage/butter as quiet
 * decoration. This replaces the older "Pigeon" plum palette with the rebrand
 * that matches the dove mark.
 *
 * Contrast was checked against WCAG AA (see comments). Anything marked
 * "decorative" must never carry body text.
 */

export const palette = {
  // light surfaces — warm paper
  paper: '#F2EEE6',
  paperRaised: '#FAF7F1',
  paperSunk: '#E7E1D5',

  // light text
  ink: '#13201B', // 14.5:1 on paper
  inkSoft: '#55625C', //  5.5:1 on paper — body secondary
  inkFaint: '#7C8780', //  3.2:1 — metadata / large text only
  hairline: '#D8D1C2',

  // brand — evergreen
  evergreen: '#0E3A31',
  evergreenDeep: '#0A2A23',
  evergreenTint: '#D7E4DD',
  onEvergreen: '#F4EFE6', // 11:1 on evergreen

  // brand — terracotta signal
  terracotta: '#A94726', //  5.0:1 on paper — links & emphasis text
  terracottaBright: '#E26D4A', // decorative / the dove's beak
  terracottaTint: '#F4DFD5',

  // quiet decoration — never body text
  sage: '#9FBFAE',
  butter: '#E8CB8A',

  // dark surfaces — evergreen night
  night: '#0B1512',
  nightRaised: '#11201B',
  nightSunk: '#07100D',
  nightInk: '#F1EDE4',
  nightInkSoft: '#A5B0A8',
  nightInkFaint: '#78847C',
  nightHairline: '#22302A',

  // dark brand
  evergreenLight: '#5FB49A', // 7.5:1 on night
  evergreenTintDark: '#16302A',
  onEvergreenDark: '#04120D',
  terracottaLight: '#E58B66',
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
