"use client";

import type { ReactElement } from "react";
import StatusPage from "@/components/layout/StatusPage";
import { useI18n } from "@/lib/i18n/LanguageProvider";

export default function NotFoundPage(): ReactElement {
  const { t } = useI18n();

  return (
    <StatusPage
      title={t("common.pages.notFound.title")}
      body={t("common.pages.notFound.body")}
    />
  );
}
