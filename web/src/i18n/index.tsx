import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Locale } from '../types/wfcl';
import { en } from './en';
import { es } from './es';
import { ptBR, type TranslationDictionary } from './ptBR';

const LOCALE_STORAGE_KEY = 'wfcl_locale';

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  'pt-BR': ptBR,
  es,
  en,
};

export const LOCALE_OPTIONS: Array<{
  code: Locale;
  shortLabel: string;
  label: string;
  region: string;
}> = [
  { code: 'pt-BR', shortLabel: 'PT', label: 'Português', region: 'Brasil' },
  { code: 'es', shortLabel: 'ES', label: 'Español', region: 'Internacional' },
  { code: 'en', shortLabel: 'EN', label: 'English', region: 'Global' },
];

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationDictionary;
  formatDate: (iso: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'pt-BR' || saved === 'es' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'pt-BR';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access restrictions
    }
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
  };

  const value = useMemo<I18nContextValue>(() => {
    const formatDate = (iso: string): string => {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) {
        return '';
      }
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date);
    };

    return {
      locale,
      setLocale,
      t: DICTIONARIES[locale],
      formatDate,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
