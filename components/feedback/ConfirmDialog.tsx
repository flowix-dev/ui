"use client";

import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactElement } from "react";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import type { ConfirmOptions } from "./ConfirmProvider";

interface ConfirmDialogProps {
  options: ConfirmOptions;
  onResolve: (confirmed: boolean) => void;
}

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  options,
  onResolve,
}: ConfirmDialogProps): ReactElement {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    cancelRef.current?.focus();
    return () => {
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onResolve(false);
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (event.shiftKey) {
        if (activeElement === first || !panel.contains(activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (activeElement === last || !panel.contains(activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onResolve]);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onResolve(false);
    }
  };

  const confirmClassName =
    options.variant === "danger"
      ? "btn-primary bg-semantic-error text-on-primary"
      : "btn-primary";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4"
      onClick={handleBackdropClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={options.message ? messageId : undefined}
        className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft"
      >
        <h2
          id={titleId}
          className="break-words text-display text-base text-ink"
        >
          {options.title}
        </h2>
        {options.message && (
          <p
            id={messageId}
            className="mt-2 break-words text-sm leading-relaxed text-body"
          >
            {options.message}
          </p>
        )}
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => onResolve(false)}
            className="btn-secondary"
          >
            {options.cancelLabel ?? t("common.actions.cancel")}
          </button>
          <button
            type="button"
            onClick={() => onResolve(true)}
            className={confirmClassName}
          >
            {options.confirmLabel ?? t("common.actions.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
