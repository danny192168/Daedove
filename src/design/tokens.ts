/**
 * Daedove design tokens — the "Letterpress" system.
 *
 * Two tiers. `neutral`, `accent`, `gold`, `danger`, `success` and `info` are
 * primitive ramps. Components never read them directly; the semantic roles in
 * `theme.tsx` are the only colours a screen may use.
 *
 * Charcoal ink on bone paper, with two spot colours: vermilion carries action
 * (buttons, send, selection); marigold carries warmth and attention (unread,
 * presence-adjacent highlights, typing). Status hues sit at least 30° away
 * from both spots so a destructive action never reads as the brand.
 *
 * Contrast below is WCAG 2 against the surface the colour actually renders on.
 * See DESIGN.md for the measured pair table.
 */

/** Warm bone-to-charcoal neutral. Carries 80% of the interface. */
export const neutral = {
  50: '#F4F0E6', // bone — page background
  100: '#EDE8DC', // rows, inputs, cards
  200: '#EAE5D9', // composer well, media placeholder
  300: '#D3CBBA', // separator
  400: '#C1B8A6',
  500: '#A8A197', // dark-mode secondary text (6.8:1 on charcoal)
  600: '#7E756A', // light-mode control border (4:1 on canvas)
  650: '#8A8276', // dark-mode control border
  700: '#665F55', // body secondary (5.5:1 on canvas, 5:1 on sunk)
  800: '#3A352E', // dark separator
  900: '#1B1A18', // charcoal — body primary (15.3:1 on canvas)
  925: '#25231F', // dark raised surface
  950: '#1B1A18', // dark page background
  975: '#2E2B25', // dark sunken well
} as const;

/** Signal — vermilion. 500 is the light fill, 400 the dark accent. */
export const accent = {
  50: '#FBEAE6',
  100: '#F0DED6', // selected rows, badges
  200: '#F6C4B6',
  300: '#EFA18E',
  350: '#F07C66', // dark-mode fill under press
  400: '#E8654E', // dark-mode accent and fill; charcoal label 5.3:1
  450: '#D8432F',
  500: '#C63624', // light accent text (4.7:1) and fill; white label 5.3:1
  600: '#B83020',
  700: '#A92C1D', // solid fill hover
  800: '#8A2418',
  900: '#6B1C13', // dark selected surface
  950: '#4A130D',
} as const;

/** Oxblood red, ~35° from vermilion, so destructive never reads as brand. */
export const danger = {
  400: '#E87985', // dark-mode danger text (6.2:1 on charcoal)
  600: '#9B2130', // danger text on light (7.0:1 on canvas)
} as const;

/**
 * Marigold — the second spot colour. Warm counterweight to vermilion:
 * unread state, warmth highlights, the typing indicator. Fills always carry
 * charcoal ink, never white. Text on paper uses 700+. Hue drifts 84°→49° as
 * the ramp deepens, like an ochre print run. Measured: charcoal on 500 is
 * 8.1:1 on bone; white on 700 is 5.0:1; bone on 800 is 6.2:1.
 */
export const marigold = {
  50: '#FFFBEB',
  100: '#FEF3C7', // selected-row tint on light
  200: '#FDE68A',
  300: '#FCD34D', // dark-mode accent ink
  400: '#FBBF24', // dark-mode fill; charcoal label 10.4:1
  500: '#F59E0B', // light-mode fill; charcoal label 8.1:1
  600: '#D97706', // light fill under press
  700: '#B45309', // white label 5.0:1
  800: '#92400E', // light-mode on-canvas gold ink, 6.2:1
  900: '#78350F',
  950: '#451A03',
} as const;

/** Muted green, OKLCH h≈150. */
export const success = {
  400: '#6CB17B', // dark-mode success text (6.8:1 on night)
  700: '#215E32', // success text on light (7.4:1 on canvas)
} as const;

/** Ink blue, OKLCH h≈250 — translation and informational states. */
export const info = {
  400: '#61A3E6', // dark-mode info text (6.6:1 on night)
  700: '#00518F', // info text on light (7.8:1 on canvas)
} as const;

/** All primitive ramps in one object, for tooling and documentation. */
export const ramps = { neutral, accent, marigold, danger, success, info } as const;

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
  sans: 'Outfit',
  sansMedium: 'Outfit-Medium',
  sansSemiBold: 'Outfit-SemiBold',
  /** Display face — wordmark, screen titles, heroes. Latin only. */
  display: 'Excon',
  displayMedium: 'Excon-Medium',
  displayBold: 'Excon-Bold',
  korean: 'Pretendard',
  koreanSemiBold: 'Pretendard-SemiBold',
  mono: 'CommitMono',
  monoBold: 'CommitMono-Bold',
} as const;

export type Weight = 'regular' | 'medium' | 'semibold';

/**
 * React Native has no CSS fallback chain: a Hangul string set in Outfit is
 * handed to the device's Korean face, not to the next family in a list. Every
 * string therefore resolves its own family — Hangul in Pretendard, Latin in
 * Outfit — while keeping the same weight.
 */
export function familyFor(weight: Weight, korean = false): string {
  if (korean) {
    return weight === 'semibold' ? fontFamily.koreanSemiBold : fontFamily.korean;
  }
  if (weight === 'semibold') return fontFamily.sansSemiBold;
  if (weight === 'medium') return fontFamily.sansMedium;
  return fontFamily.sans;
}

/**
 * Display roles resolve to Excon, mirroring the web's display face. Excon is
 * Latin-only and ships no Korean cut, so a Hangul string in those slots falls
 * back to Pretendard Semibold rather than a missing glyph.
 */
export const displayVariants = ['heading', 'display', 'hero'] as const;
export type DisplayVariant = (typeof displayVariants)[number];

export function displayFamily(variant: DisplayVariant, korean = false): string {
  if (korean) return fontFamily.koreanSemiBold;
  return variant === 'hero' ? fontFamily.displayBold : fontFamily.displayMedium;
}

export function isDisplayVariant(variant: string): variant is DisplayVariant {
  return (displayVariants as readonly string[]).includes(variant);
}

/** Any Hangul syllable, jamo, or compatibility jamo. */
export const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7A3]/;

export function hasHangul(value: string | undefined | null): boolean {
  return typeof value === 'string' && HANGUL.test(value);
}

/**
 * 11 / 13 / 15 / 17 / 18 / 21 / 27 / 34 — no 14px-everywhere mush.
 * Outfit's x-height is larger than the previous face, so body sits at 15/22.
 * All metadata (timestamps, counts, delivery state) is mono.
 *
 * Display roles (heading, display, hero) are Excon, mirroring the web's
 * display face, and track at -0.03em. Excon is Latin-only, so those three
 * slots re-resolve to Pretendard when the string carries Hangul.
 */
export const type = {
  micro: { fontFamily: fontFamily.mono, fontSize: 11, lineHeight: 15, letterSpacing: 0.4 },
  caption: { fontFamily: familyFor('regular'), fontSize: 13, lineHeight: 18 },
  body: { fontFamily: familyFor('regular'), fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: familyFor('medium'), fontSize: 15, lineHeight: 22 },
  lede: { fontFamily: familyFor('regular'), fontSize: 18, lineHeight: 29, letterSpacing: -0.1 },
  title: { fontFamily: familyFor('semibold'), fontSize: 17, lineHeight: 23, letterSpacing: -0.17 },
  heading: { fontFamily: fontFamily.displayMedium, fontSize: 21, lineHeight: 26, letterSpacing: -0.63 },
  display: { fontFamily: fontFamily.displayMedium, fontSize: 27, lineHeight: 30, letterSpacing: -0.81 },
  hero: { fontFamily: fontFamily.displayBold, fontSize: 34, lineHeight: 38, letterSpacing: -1.02 },
} as const;

/** Weight per variant, so Text can re-resolve the family for Hangul. */
export const typeWeight: Record<keyof typeof type, Weight> = {
  micro: 'regular',
  caption: 'regular',
  body: 'regular',
  bodyStrong: 'medium',
  lede: 'regular',
  title: 'semibold',
  heading: 'medium',
  display: 'medium',
  hero: 'semibold',
};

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
