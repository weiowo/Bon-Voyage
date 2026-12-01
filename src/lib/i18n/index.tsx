'use client';

import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import {
  LOCALES, MESSAGES, type Locale, type MessageKey,
} from './messages';

export { LOCALES, type Locale, type MessageKey } from './messages';

const STORAGE_KEY = 'locale';

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
}

/** Picks the closest supported locale from the browser's language list. */
function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'zh-TW';
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
  const match = preferred
    .map((lang) => lang.toLowerCase().slice(0, 2))
    .find((prefix) => ['zh', 'ja', 'en'].includes(prefix));
  if (match === 'ja') return 'ja';
  if (match === 'en') return 'en';
  return 'zh-TW';
}

function readStoredLocale(): Locale | undefined {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return LOCALES.find((l) => l === stored);
  } catch {
    return undefined;
  }
}

function format(template: string, values?: Record<string, string | number>) {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (
    name in values ? String(values[name]) : match
  ));
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // Start in zh-TW so server and first client render match; switch after mount.
  const [locale, setLocaleState] = useState<Locale>('zh-TW');

  useEffect(() => {
    setLocaleState(readStoredLocale() ?? detectLocale());
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable */ }
  }, []);

  const t = useCallback<Translate>(
    (key, values) => format(MESSAGES[locale][key] ?? MESSAGES['zh-TW'][key] ?? key, values),
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>');
  return value;
}
