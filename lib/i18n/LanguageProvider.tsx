"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  type Language,
} from "./config";
import { dictionaries } from "./messages";

export type LocalizedText = Partial<Record<Language, string>> | string | null;

type TranslationParams = Record<string, string | number>;

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, params?: TranslationParams) => string;
  localized: (value: LocalizedText | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function lookup(dictionary: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((current, part) => {
    if (current && typeof current === "object" && part in current) {
      return (current as Record<string, unknown>)[part];
    }
    return undefined;
  }, dictionary);
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

function pickLocalized(
  value: LocalizedText | undefined,
  language: Language,
): string {
  if (!value) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  return value[language] || value.en || value.es || "";
}

export function LanguageProvider({
  initialLanguage,
  children,
}: {
  initialLanguage: Language;
  children: React.ReactNode;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch (error) {
      console.warn("Could not persist the language preference", error);
    }
    document.cookie = `${LANGUAGE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "es" ? "en" : "es");
  }, [language, setLanguage]);

  const t = useCallback(
    (key: string, params?: TranslationParams) => {
      const dictionary = dictionaries[language] as unknown;
      const fallback = dictionaries[DEFAULT_LANGUAGE] as unknown;
      const value = lookup(dictionary, key) ?? lookup(fallback, key);
      if (typeof value !== "string") {
        return key;
      }
      return interpolate(value, params);
    },
    [language],
  );

  const localized = useCallback(
    (value: LocalizedText | undefined) => pickLocalized(value, language),
    [language],
  );

  const contextValue = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t, localized }),
    [language, setLanguage, toggleLanguage, t, localized],
  );

  return (
    <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within a LanguageProvider");
  }
  return context;
}
