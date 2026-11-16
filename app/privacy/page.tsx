"use client";

import Link from "next/link";
import { FlowixLogo } from "@/components/marketing/icons";
import LanguageToggle from "@/components/i18n/LanguageToggle";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { useI18n } from "@/lib/i18n/LanguageProvider";

export default function PrivacyPage() {
  const { t, language } = useI18n();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="fixed right-4 top-3 z-50 flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>

      <header className="border-b border-hairline bg-canvas">
        <nav className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <FlowixLogo />
            <span className="text-display text-base font-semibold text-ink">
              {t("common.appName")}
            </span>
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-display text-3xl font-semibold text-ink">
          {t("legal.privacy.title")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {t("legal.lastUpdated", {
            date: new Date().toLocaleDateString(
              language === "es" ? "es-AR" : "en-US",
            ),
          })}
        </p>

        <div className="prose prose-sm mt-8 max-w-none space-y-6 text-body">
          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.1.title")}
            </h2>
            <p>{t("legal.privacy.sections.1.body")}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(
                ["account", "content", "files", "messages", "billing"] as const
              ).map((key) => (
                <li key={key}>{t(`legal.privacy.sections.1.items.${key}`)}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.2.title")}
            </h2>
            <p>{t("legal.privacy.sections.2.body")}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(
                ["provide", "process", "notify", "support", "fraud"] as const
              ).map((key) => (
                <li key={key}>{t(`legal.privacy.sections.2.items.${key}`)}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.3.title")}
            </h2>
            <p>{t("legal.privacy.sections.3.body")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.4.title")}
            </h2>
            <p>{t("legal.privacy.sections.4.body")}</p>
            <ul className="list-disc pl-5 space-y-1">
              {(["cloud", "ai", "email"] as const).map((key) => (
                <li key={key}>{t(`legal.privacy.sections.4.items.${key}`)}</li>
              ))}
            </ul>
            <p>{t("legal.privacy.sections.4.outro")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.5.title")}
            </h2>
            <p>{t("legal.privacy.sections.5.body")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.6.title")}
            </h2>
            <p>{t("legal.privacy.sections.6.body")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.7.title")}
            </h2>
            <p>{t("legal.privacy.sections.7.body")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.8.title")}
            </h2>
            <p>{t("legal.privacy.sections.8.body")}</p>
          </section>

          <section>
            <h2 className="text-display text-xl font-semibold text-ink">
              {t("legal.privacy.sections.9.title")}
            </h2>
            <p>
              {t("legal.privacy.sections.9.body")}{" "}
              <a
                href="mailto:privacy@basilioalvarez.com"
                className="text-link hover:underline"
              >
                {t("legal.privacy.sections.9.email")}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
