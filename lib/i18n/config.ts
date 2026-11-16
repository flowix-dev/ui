export const LANGUAGES = ["en", "es"] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "es";

export const LANGUAGE_COOKIE = "flowix-lang";

export const LANGUAGE_STORAGE_KEY = "flowix-lang";

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "EN",
  es: "ES",
};

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "es";
}

export function normalizeLanguage(value?: string | null): Language | null {
  if (!value) {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === "en" || normalized.startsWith("en-")) {
    return "en";
  }
  if (normalized === "es" || normalized.startsWith("es-")) {
    return "es";
  }
  return null;
}

export function detectLanguageFromHeader(header?: string | null): Language {
  if (!header) {
    return "en";
  }
  const first = header
    .split(",")
    .map((part) => part.trim().split(";")[0])
    .find(Boolean);
  return normalizeLanguage(first) ?? "en";
}

export function detectBrowserLanguage(): Language {
  if (typeof navigator === "undefined") {
    return DEFAULT_LANGUAGE;
  }
  const candidates = [navigator.language, ...(navigator.languages ?? [])];
  for (const candidate of candidates) {
    const language = normalizeLanguage(candidate);
    if (language) {
      return language;
    }
  }
  return "en";
}
