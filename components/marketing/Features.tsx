"use client";

import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import SectionHeading from "./SectionHeading";
import {
  WorkflowIcon,
  AssistantIcon,
  ChatbotIcon,
  ChatIcon,
  ArrowRightIcon,
} from "./icons";

interface Feature {
  id: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const FEATURES: Feature[] = [
  {
    id: "workflows",
    icon: WorkflowIcon,
  },
  {
    id: "asistentes",
    icon: AssistantIcon,
  },
  {
    id: "chatbots",
    icon: ChatbotIcon,
  },
  {
    id: "modelos",
    icon: ChatIcon,
  },
];

export default function Features() {
  const { t } = useI18n();

  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <SectionHeading
        eyebrow={t("marketing.features.eyebrow")}
        title={t("marketing.features.title")}
        description={t("marketing.features.description")}
      />
      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => (
          <article
            key={feature.id}
            id={feature.id}
            className="group flex flex-col rounded-lg border border-hairline-strong bg-surface-card p-6 text-left shadow-soft transition hover:border-primary/40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-surface-strong text-ink transition group-hover:bg-primary group-hover:text-on-primary">
              <feature.icon className="h-4 w-4" />
            </span>
            <h3 className="text-display mt-5 text-[1.0625rem] text-ink">
              {t(`marketing.features.items.${feature.id}.title`)}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-body">
              {t(`marketing.features.items.${feature.id}.body`)}
            </p>
            <Link
              href="/register"
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
            >
              {t("marketing.features.cta")}
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
