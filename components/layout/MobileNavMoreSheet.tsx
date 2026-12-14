"use client";

import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import MobileNavLink from "./MobileNavLink";
import { SECONDARY_LINKS, isNavActive } from "./mobileNavItems";
import { useI18n } from "@/lib/i18n/LanguageProvider";

interface MobileNavMoreSheetProps {
  open: boolean;
  onClose: () => void;
}

const focusableSelector = "a[href], button:not([disabled])";

export default function MobileNavMoreSheet({
  open,
  onClose,
}: MobileNavMoreSheetProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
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
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-ink/40 md:hidden"
        aria-hidden="true"
        onClick={handleBackdropClick}
      />
      <div
        ref={panelRef}
        id="mobile-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-more-title"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-lg rounded-t-xl border-t border-hairline-strong bg-canvas p-4 shadow-soft md:hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="mobile-more-title"
            className="text-base font-semibold text-ink"
          >
            {t("nav.mobile.more")}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("nav.closeMenu")}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition hover:bg-surface-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
        <ul className="mt-4 flex flex-col gap-1">
          {SECONDARY_LINKS.map((link) => (
            <li key={link.href}>
              <MobileNavLink
                href={link.href}
                label={t(link.labelKey)}
                icon={link.icon}
                active={isNavActive(pathname, link.href)}
                variant="sheet"
                onNavigate={onClose}
              />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
