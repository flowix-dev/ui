"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";
import { LANGUAGE_LABELS } from "@/lib/i18n/config";

export default function LanguageToggle() {
  const { language, setLanguage, t } = useI18n();
  const next = language === "es" ? "en" : "es";

  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      title={t("nav.language.switchTo", {
        language: t(`nav.language.${next}`),
      })}
      aria-label={t("nav.language.current", {
        language: t(`nav.language.${language}`),
      })}
      className="flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline-strong bg-surface-card px-2 py-1 text-xs text-body transition hover:bg-surface-strong"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span>{LANGUAGE_LABELS[language]}</span>
    </button>
  );
}
