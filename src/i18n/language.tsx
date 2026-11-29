import React, { createContext, useContext, useMemo } from 'react';
import { useLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { en, ko, type TranslationKey } from './strings';

export type Language = 'en' | 'ko';

type LanguageStore = {
  language: Language | null;
  setLanguage: (language: Language) => void;
};

export const useLanguageStore = create<LanguageStore>()(
  persist(
    (set) => ({
      language: null,
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'daedove-language',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatTime: (value: Date | number | string) => string;
  formatDate: (value: Date | number | string) => string;
};

const LanguageCtx = createContext<LanguageContextValue | null>(null);

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : `{${key}}`
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locales = useLocales();
  const storedLanguage = useLanguageStore((state) => state.language);
  const setStoredLanguage = useLanguageStore((state) => state.setLanguage);

  const language: Language =
    storedLanguage ?? (locales[0]?.languageCode === 'ko' ? 'ko' : 'en');

  const value = useMemo<LanguageContextValue>(() => {
    const dictionary = language === 'ko' ? ko : en;
    const localeTag = language === 'ko' ? 'ko-KR' : 'en-US';
    const timeFormatter = new Intl.DateTimeFormat(localeTag, {
      hour: '2-digit',
      minute: '2-digit',
    });
    const dateFormatter = new Intl.DateTimeFormat(localeTag, {
      month: 'short',
      day: 'numeric',
    });

    return {
      language,
      setLanguage: setStoredLanguage,
      t: (key, vars) => interpolate(dictionary[key as TranslationKey] ?? en[key as TranslationKey] ?? key, vars),
      formatTime: (value) => {
        const date = value instanceof Date ? value : new Date(value);
        return timeFormatter.format(date);
      },
      formatDate: (value) => {
        const date = value instanceof Date ? value : new Date(value);
        return dateFormatter.format(date);
      },
    };
  }, [language, setStoredLanguage]);

  return <LanguageCtx.Provider value={value}>{children}</LanguageCtx.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageCtx);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}