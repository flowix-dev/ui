"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/LanguageProvider";

export default function CtaBand() {
  const { t } = useI18n();

  return (
    <section className="border-t border-hairline">
      <div className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
        <h2 className="text-display mx-auto max-w-3xl text-[1.75rem] leading-[1.2] text-ink sm:text-[2.5rem] lg:text-[3rem]">
          {t("marketing.cta.title")}
        </h2>
        <div className="mx-auto mt-8 max-w-md flow-line" aria-hidden="true" />
        <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed text-body sm:text-lg">
          {t("marketing.cta.body")}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/register" className="btn-primary">
            {t("marketing.cta.primary")}
          </Link>
          <Link href="/signin" className="btn-secondary">
            {t("marketing.cta.secondary")}
          </Link>
        </div>
      </div>
    </section>
  );
}
