"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import DeviceMockup from "./DeviceMockup";

export default function Hero() {
  const { t } = useI18n();

  return (
    <section className="hero-wash">
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-24 lg:pt-28">
        <span className="eyebrow justify-center">
          {t("marketing.hero.eyebrow")}
        </span>
        <h1 className="text-display mx-auto mt-6 max-w-4xl text-[1.75rem] leading-[1.15] tracking-[-0.03em] text-ink sm:text-[2.5rem] lg:text-[3.25rem]">
          {t("marketing.hero.title")}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-body sm:text-lg">
          {t("marketing.hero.body")}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/register" className="btn-primary">
            {t("marketing.hero.primaryCta")}
          </Link>
          <Link href="#features" className="btn-secondary">
            {t("marketing.hero.secondaryCta")}
          </Link>
        </div>
        <div className="mx-auto mt-8 max-w-md flow-line" aria-hidden="true" />
        <DeviceMockup />
      </div>
    </section>
  );
}
