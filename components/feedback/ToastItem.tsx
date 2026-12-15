"use client";

import { useEffect } from "react";
import type { ReactElement } from "react";
import { useI18n } from "@/lib/i18n/LanguageProvider";

export type ToastVariant = "success" | "error" | "info";

export interface ToastRecord {
  id: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
}

interface ToastItemProps {
  toast: ToastRecord;
  onDismiss: (id: string) => void;
}

const accentClasses: Record<ToastVariant, string> = {
  success: "border-l-semantic-success",
  error: "border-l-semantic-error",
  info: "border-l-hairline-strong",
};

const dotClasses: Record<ToastVariant, string> = {
  success: "bg-semantic-success",
  error: "bg-semantic-error",
  info: "bg-muted",
};

export function ToastItem({ toast, onDismiss }: ToastItemProps): ReactElement {
  const { t } = useI18n();

  useEffect(() => {
    if (toast.durationMs <= 0) {
      return;
    }
    const timer = setTimeout(() => onDismiss(toast.id), toast.durationMs);
    return () => clearTimeout(timer);
  }, [toast.id, toast.durationMs, onDismiss]);

  const role = toast.variant === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      aria-atomic="true"
      className={`pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-hairline-strong border-l-4 bg-surface-card p-3 shadow-soft ${accentClasses[toast.variant]}`}
    >
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClasses[toast.variant]}`}
        aria-hidden="true"
      />
      <p className="min-w-0 flex-1 break-words text-sm text-ink">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label={t("common.feedback.dismiss")}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition hover:bg-surface-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </div>
  );
}
