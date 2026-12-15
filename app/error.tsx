"use client";

import type { ReactElement } from "react";
import StatusPage from "@/components/layout/StatusPage";
import { useI18n } from "@/lib/i18n/LanguageProvider";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps): ReactElement {
  const { t } = useI18n();

  return (
    <StatusPage
      title={t("common.pages.error.title")}
      body={t("common.pages.error.body")}
      onRetry={reset}
    />
  );
}
