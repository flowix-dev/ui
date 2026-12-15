"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";
import type { SaveStatus } from "@/store/workflowSlice";

interface SaveStatusBarProps {
  status: SaveStatus;
  error: string | null;
  dirty: boolean;
  saving: boolean;
  onRetry: () => void;
}

export default function SaveStatusBar({
  status,
  error,
  dirty,
  saving,
  onRetry,
}: SaveStatusBarProps) {
  const { t } = useI18n();

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
      {dirty && (
        <span className="rounded-full bg-accent-warning/15 px-2 py-0.5 font-medium text-accent-warning">
          {t("workflows.editor.unsavedChanges")}
        </span>
      )}
      {status === "saving" && (
        <span role="status" aria-live="polite" className="text-muted">
          {t("workflows.editor.saveStatus.saving")}
        </span>
      )}
      {status === "saved" && (
        <span
          role="status"
          aria-live="polite"
          className="font-medium text-semantic-success"
        >
          {t("workflows.editor.saveStatus.saved")}
        </span>
      )}
      {status === "error" && (
        <span
          role="alert"
          className="flex min-w-0 flex-wrap items-center gap-2 font-medium text-semantic-error"
        >
          <span>{t("workflows.editor.saveStatus.failed")}</span>
          {error && (
            <span className="min-w-0 break-words font-normal">{error}</span>
          )}
          <button
            type="button"
            onClick={onRetry}
            disabled={saving}
            className="rounded border border-hairline-strong bg-surface-card px-2 py-0.5 text-xs font-medium text-body transition hover:bg-surface-strong disabled:opacity-50"
          >
            {t("common.retry")}
          </button>
        </span>
      )}
    </div>
  );
}
