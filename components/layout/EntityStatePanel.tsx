"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/LanguageProvider";

interface EntityStatePanelProps {
  status: "loading" | "notFound" | "error";
  notFoundMessage: string;
  loadErrorMessage: string;
  serverMessage: string | null;
  backLabel: string;
  backHref: string;
  onRetry: () => void;
}

export default function EntityStatePanel({
  status,
  notFoundMessage,
  loadErrorMessage,
  serverMessage,
  backLabel,
  backHref,
  onRetry,
}: EntityStatePanelProps) {
  const { t } = useI18n();

  if (status === "loading") {
    return (
      <div
        className="flex flex-1 items-center justify-center px-6 text-sm text-muted"
        aria-busy="true"
      >
        {t("common.actions.loading")}
      </div>
    );
  }

  const isError = status === "error";

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <div
        role={isError ? "alert" : undefined}
        className="flex flex-col items-center gap-2"
      >
        <p className="text-base text-ink">
          {isError ? loadErrorMessage : notFoundMessage}
        </p>
        {isError && serverMessage && (
          <p className="text-sm text-semantic-error">{serverMessage}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onRetry} className="btn-primary">
          {t("common.retry")}
        </button>
        <Link href={backHref} className="btn-secondary">
          {backLabel}
        </Link>
      </div>
    </div>
  );
}
