import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { neutral, accent, marigold, danger, success, info, space, radius, type, springs, durations } from './tokens';

export type Mode = 'light' | 'dark' | 'system';

type ThemeStore = { mode: Mode; setMode: (m: Mode) => void };
export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({ mode: 'system', setMode: (mode) => set({ mode }) }),
    { name: 'daedove-theme', storage: createJSONStorage(() => AsyncStorage) }
  )
);

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceSunk: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  /** Separator only — dividers between content. */
  hairline: string;
  /** Control edges — inputs, outlined buttons. 3:1 against the surface. */
  border: string;
  /** Icons, focus ring and accent text (vermilion = action). */
  accent: string;
  /** Solid fill: buttons, sent bubbles. Carries on-fill text. */
  accentStrong: string;
  /** Solid fill under a press. */
  accentStrongHover: string;
  accentTint: string;
  onAccent: string;
  /** Second spot colour — warmth and attention (unread, presence-adjacent
   * warmth). Fills always carry onGold ink, never white. */
  gold: string;
  onGold: string;
  /** Gold fill under a press. */
  goldPressed: string;
  /** Soft warm fill — selected rows, warm banners. */
  goldTint: string;
  /** Gold ink on canvas — AA at text sizes. */
  goldInk: string;
  /** Presence dot. The only green used as a fill; never a text colour. */
  presence: string;
  danger: string;
  success: string;
  info: string;
};

const lightColors: ThemeColors = {
  bg: neutral[50],
  surface: neutral[100],
  surfaceSunk: neutral[200],
  text: neutral[900], // 15.3:1 on canvas
  textSecondary: neutral[700], //  5.5:1 on canvas, 5.0:1 on sunk
  textTertiary: neutral[700],
  hairline: neutral[300],
  border: neutral[600], //  4.0:1 on canvas, 3.1:1 on surface
  accent: accent[500], //  4.7:1 on canvas
  accentStrong: accent[500], //  white label 5.3:1
  accentStrongHover: accent[700],
  accentTint: accent[100],
  onAccent: '#FFFFFF',
  gold: marigold[500], //   charcoal label 8.1:1
  onGold: neutral[900],
  goldPressed: marigold[600],
  goldTint: marigold[100],
  goldInk: marigold[800], // 6.2:1 on canvas
  presence: '#15803D', // 4.4:1 on bone — dot only, never text
  danger: danger[600], //  7.0:1 on canvas
  success: success[700], //  7.4:1 on canvas
  info: info[700], //  7.8:1 on canvas
};

const darkColors: ThemeColors = {
  bg: neutral[950],
  surface: neutral[925],
  surfaceSunk: neutral[975],
  text: neutral[50], // 15.3:1 on charcoal
  textSecondary: neutral[500], //  6.8:1 on charcoal
  textTertiary: neutral[500],
  hairline: neutral[800],
  border: neutral[650], //  4.1:1 on charcoal — control edges only
  accent: accent[400], //  5.3:1 on charcoal
  accentStrong: accent[400], //  charcoal label 5.3:1
  accentStrongHover: accent[350],
  accentTint: '#3A221B', //  dark selected surface — matches the web's --tint
  onAccent: neutral[900], // ink on the bright fill, never white
  gold: marigold[400], //     charcoal label 10.4:1
  onGold: neutral[900],
  goldPressed: marigold[500],
  goldTint: '#2E2410', // 13.5:1 vs body ink
  goldInk: marigold[300], // 12.1:1 on charcoal
  presence: '#4ADE80', // 10.0:1 on charcoal — dot only, never text
  danger: danger[400], //  6.2:1 on charcoal
  success: success[400], //  6.8:1 on charcoal
  info: info[400], //  6.6:1 on charcoal
};

export type Theme = {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  space: typeof space;
  radius: typeof radius;
  type: typeof type;
  springs: typeof springs;
  durations: typeof durations;
};

const ThemeCtx = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const mode = useThemeStore((s) => s.mode);
  const resolved: 'light' | 'dark' =
    mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const theme: Theme = {
    mode: resolved,
    colors: resolved === 'dark' ? darkColors : lightColors,
    space,
    radius,
    type,
    springs,
    durations,
  };
  return <ThemeCtx.Provider value={theme}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeCtx);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}
