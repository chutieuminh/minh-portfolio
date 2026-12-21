'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import type { Locale, LocalizedText } from '@/types/domain';
import { dictionaries, type Dictionary } from './dictionaries';

const LOCALE_STORAGE_KEY = 'tnm_locale';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
  localize: (text: LocalizedText | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children, initialLocale = 'en' }: { children: React.ReactNode; initialLocale?: Locale }) {
  // Default language per BA requirement: English
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useIsomorphicLayoutEffect(() => {
    try {
      const query = new URLSearchParams(window.location.search).get('lang');
      const stored = query === 'en' || query === 'vi' ? query : window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored === 'vi' || stored === 'en') {
        if (stored !== initialLocale) {
          setLocaleState(stored);
        }
        document.documentElement.lang = stored;
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
  }, [initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.cookie = `tnm_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'vi' : 'en');
  }, [locale, setLocale]);

  // BR15: Controlled fallback if a translation for the active locale is empty
  const localize = useCallback(
    (text: LocalizedText | null | undefined): string => {
      if (!text) return '';
      const primary = text[locale]?.trim();
      if (primary) return primary;
      const fallbackLocale: Locale = locale === 'en' ? 'vi' : 'en';
      return text[fallbackLocale]?.trim() ?? '';
    },
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: dictionaries[locale],
      localize,
    }),
    [locale, setLocale, toggleLocale, localize],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
