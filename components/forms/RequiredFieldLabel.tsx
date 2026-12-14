"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";

interface RequiredFieldLabelProps {
  htmlFor: string;
  label: string;
}

export default function RequiredFieldLabel({
  htmlFor,
  label,
}: RequiredFieldLabelProps) {
  const { t } = useI18n();
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1 block text-sm font-medium text-ink"
    >
      {label}{" "}
      <span className="text-semantic-error" aria-hidden="true">
        *
      </span>
      <span className="sr-only"> ({t("common.validation.requiredLabel")})</span>
    </label>
  );
}
