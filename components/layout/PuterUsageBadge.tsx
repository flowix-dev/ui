"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";

const PUTER_USAGE_URL = "https://puter.com/dashboard#usage";

export default function PuterUsageBadge() {
  const { t } = useI18n();
  return (
    <a
      href={PUTER_USAGE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="badge-pill transition hover:bg-surface-strong"
      title={t("common.puter.badgeTitle")}
    >
      Puter
    </a>
  );
}
