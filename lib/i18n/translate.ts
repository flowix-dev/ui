import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  isLanguage,
} from "./config";
import { dictionaries } from "./messages";

type TranslationParams = Record<string, string | number>;

function currentLanguage() {
  if (typeof window === "undefined") {
    return DEFAULT_LANGUAGE;
  }
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) {
      return stored;
    }
  } catch (error) {
    console.warn("Could not read the stored language", error);
  }
  const cookie = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${LANGUAGE_COOKIE}=`));
  const fromCookie = cookie?.split("=")[1];
  if (isLanguage(fromCookie)) {
    return fromCookie;
  }
  return DEFAULT_LANGUAGE;
}

function lookup(dictionary: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((current, part) => {
    if (current && typeof current === "object" && part in current) {
      return (current as Record<string, unknown>)[part];
    }
    return undefined;
  }, dictionary);
}

export function translate(key: string, params?: TranslationParams): string {
  const language = currentLanguage();
  const dictionary = dictionaries[language] as unknown;
  const fallback = dictionaries[DEFAULT_LANGUAGE] as unknown;
  const value = lookup(dictionary, key) ?? lookup(fallback, key);
  if (typeof value !== "string") {
    return key;
  }
  if (!params) {
    return value;
  }
  return value.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
