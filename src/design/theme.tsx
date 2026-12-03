import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { palette, space, radius, type, springs, durations } from './tokens';

export type Mode = 'light' | 'dark' | 'system';

type ThemeStore = { mode: Mode; setMode: (m: Mode) => void };
export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({ mode: 'system', setMode: (mode) => set({ mode }) }),
    { name: 'daedove-theme', storage: createJSONStorage(() => AsyncStorage) }
  )
);

export type ThemeColors = {
  bg: string; surface: string; surfaceSunk: string;
  text: string; textSecondary: string; textTertiary: string;
  hairline: string; accent: string; accentTint: string; onAccent: string;
  danger: string; success: string; highlight: string; iconMuted: string;
};

const lightColors: ThemeColors = {
  bg: palette.paper, surface: palette.paperRaised, surfaceSunk: palette.paperSunk,
  text: palette.ink, textSecondary: palette.inkSoft, textTertiary: palette.inkFaint,
  hairline: palette.hairline, accent: palette.evergreen, accentTint: palette.evergreenTint,
  onAccent: palette.onEvergreen, danger: palette.terracotta, success: '#3E6B57',
  highlight: palette.butter, iconMuted: palette.inkFaint,
};

const darkColors: ThemeColors = {
  bg: palette.night, surface: palette.nightRaised, surfaceSunk: palette.nightSunk,
  text: palette.nightInk, textSecondary: palette.nightInkSoft, textTertiary: palette.nightInkFaint,
  hairline: palette.nightHairline, accent: palette.evergreenLight, accentTint: palette.evergreenTintDark,
  onAccent: palette.onEvergreenDark, danger: palette.terracottaLight, success: '#7FB79E',
  highlight: '#5A4A2E', iconMuted: palette.nightInkSoft,
};

export type Theme = {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  space: typeof space; radius: typeof radius; type: typeof type;
  springs: typeof springs; durations: typeof durations;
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
    space, radius, type, springs, durations,
  };
  return <ThemeCtx.Provider value={theme}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeCtx);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}