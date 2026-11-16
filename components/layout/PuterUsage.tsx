"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";

const PUTER_USAGE_URL = "https://puter.com/dashboard#usage";

export default function PuterUsage() {
  const { t } = useI18n();
  return (
    <div>
      <h3 className="font-semibold">{t("common.puter.usageTitle")}</h3>
      <p className="mt-1 text-sm text-body">{t("common.puter.usageBody")}</p>
      <a
        href={PUTER_USAGE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary mt-3"
      >
        {t("common.puter.viewUsage")}
      </a>
    </div>
  );
}
