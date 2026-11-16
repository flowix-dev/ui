"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { FlowixLogo } from "./icons";

interface FooterColumn {
  id: string;
  links: Array<{ labelKey: string; href: string }>;
}

const COLUMNS: FooterColumn[] = [
  {
    id: "product",
    links: [
      { labelKey: "workflows", href: "#workflows" },
      { labelKey: "assistants", href: "#asistentes" },
      { labelKey: "chatbots", href: "#chatbots" },
      { labelKey: "models", href: "#modelos" },
    ],
  },
  {
    id: "legal",
    links: [
      { labelKey: "privacy", href: "/privacy" },
      { labelKey: "terms", href: "/terms" },
    ],
  },
];

export default function Footer() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-hairline bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <FlowixLogo />
              <span className="text-display text-base font-semibold text-ink">
                {t("common.appName")}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-body">
              {t("marketing.footer.tagline")}
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.id}>
              <h3 className="text-sm font-semibold text-ink">
                {t(`marketing.footer.columns.${column.id}`)}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.labelKey}>
                    <Link
                      href={link.href}
                      className="text-sm text-body transition hover:text-ink"
                    >
                      {t(`marketing.footer.links.${link.labelKey}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-hairline pt-8 sm:flex-row">
          <p className="text-xs text-muted">
            {t("marketing.footer.copyright", {
              year: new Date().getFullYear(),
            })}
          </p>
          <p className="text-xs text-muted">{t("marketing.footer.madeFor")}</p>
        </div>
      </div>
    </footer>
  );
}
