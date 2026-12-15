"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import LanguageToggle from "@/components/i18n/LanguageToggle";
import { useI18n } from "@/lib/i18n/LanguageProvider";

interface StatusPageProps {
  title: string;
  body: string;
  onRetry?: () => void;
}

export default function StatusPage({
  title,
  body,
  onRetry,
}: StatusPageProps): ReactElement {
  const { t } = useI18n();

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-hairline-strong bg-surface-card p-8 text-center shadow-soft">
        <p className="text-display text-base font-semibold text-ink">
          {t("common.appName")}
        </p>
        <div className="mx-auto mt-3 w-16 flow-line" aria-hidden="true" />
        <h1 className="mt-4 text-display text-2xl text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-body">{body}</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn-secondary">
              {t("common.retry")}
            </button>
          )}
          <Link href="/dashboard" className="btn-primary">
            {t("common.pages.backToDashboard")}
          </Link>
          <Link href="/" className="btn-secondary">
            {t("common.pages.backHome")}
          </Link>
        </div>
        <div className="mt-5 flex justify-center">
          <LanguageToggle />
        </div>
      </div>
    </main>
  );
}
