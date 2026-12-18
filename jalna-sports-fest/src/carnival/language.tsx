'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { messages } from './messages';

export const languages = [
  { code: 'mr', label: 'मराठी', locale: 'mr-IN' },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
  { code: 'en', label: 'English', locale: 'en-IN' },
] as const;

type Language = typeof languages[number]['code'];
type Translator = (text: string, values?: Record<string, string | number>) => string;
const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translator;
}>({ language: 'en', setLanguage: () => {}, t: text => text });

export function useLanguage() {
  return useContext(LanguageContext);
}

const STORAGE_KEY = 'jsc_language';
const initialLanguage = (): Language => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return languages.some(item => item.code === saved) ? (saved as Language) : 'en';
  } catch { return 'en'; }
};

/** No chooser page: the site opens in English, and the footer selector changes (and remembers) the language. */
export function LanguageGate({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const setLanguage = (next: Language) => {
    setLanguageState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* the choice just is not remembered */ }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    const sync = () => setLanguageState(initialLanguage());
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('storage', sync);
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: (text, values) => translate(language, text, values) }}>
      {children}
    </LanguageContext.Provider>
  );
}

function translate(language: Language, text: string, values?: Record<string, string | number>) {
  const key = text.trim();
  const shared = (window as Window & { jalnaTranslate?: (value: string, lang: Language) => string }).jalnaTranslate?.(key, language);
  const translated = language === 'en' ? key : shared && shared !== key ? shared :
    messages.get(key)?.[language === 'mr' ? 0 : 1] ?? key;
  const formatted = values ? translated.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match)) : translated;
  if (!key) return text;
  return text.replace(key, () => formatted);
}
