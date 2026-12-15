"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { MOBILE_MEDIA_QUERY, useMediaQuery } from "@/lib/useMediaQuery";

type DrawerSide = "left" | "right";
type DrawerDesktopMode = "inline" | "hidden";

interface EditorDrawerProps {
  side: DrawerSide;
  desktop: DrawerDesktopMode;
  labelledBy: string;
  onClose: () => void;
  panelClassName: string;
  children: ReactNode;
}

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const sideClasses: Record<DrawerSide, string> = {
  left: "left-0 border-r border-hairline-strong",
  right: "right-0 border-l border-hairline-strong",
};

const desktopClasses: Record<DrawerDesktopMode, string> = {
  inline:
    "md:static md:inset-auto md:z-auto md:max-w-none md:pb-0 md:shadow-none",
  hidden: "md:hidden",
};

export default function EditorDrawer({
  side,
  desktop,
  labelledBy,
  onClose,
  panelClassName,
  children,
}: EditorDrawerProps) {
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isMobile) {
      return;
    }
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const panel = panelRef.current;
    const firstFocusable = panel?.querySelector<HTMLElement>(focusableSelector);
    firstFocusable?.focus();
    return () => {
      const target = restoreFocusRef.current;
      if (target && target.isConnected) {
        target.focus();
      }
    };
  }, [isMobile]);

  useEffect(() => {
    if (!isMobile) {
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
  }, [isMobile, onClose]);

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-ink/40 md:hidden"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role={isMobile ? "dialog" : undefined}
        aria-modal={isMobile ? true : undefined}
        aria-labelledby={isMobile ? labelledBy : undefined}
        className={`fixed inset-y-0 z-50 flex flex-col pb-[env(safe-area-inset-bottom)] shadow-soft ${sideClasses[side]} ${desktopClasses[desktop]} ${panelClassName}`}
      >
        {children}
      </div>
    </>
  );
}
