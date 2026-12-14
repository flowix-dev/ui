"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";

interface ListErrorStateProps {
  onRetry: () => void;
}

export default function ListErrorState({ onRetry }: ListErrorStateProps) {
  const { t } = useI18n();

  return (
    <div className="py-12 text-center">
      <p className="mb-4 text-sm text-semantic-error">
        {t("common.loadError")}
      </p>
      <button type="button" onClick={onRetry} className="btn-primary">
        {t("common.retry")}
      </button>
    </div>
  );
}
