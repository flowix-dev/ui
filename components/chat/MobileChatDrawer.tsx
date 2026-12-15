"use client";

import { useEffect, useRef } from "react";
import type { MouseEvent, ReactElement, ReactNode } from "react";

interface MobileChatDrawerProps {
  open: boolean;
  onClose: () => void;
  drawerId: string;
  label: string;
  children: ReactNode;
}

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function MobileChatDrawer({
  open,
  onClose,
  drawerId,
  label,
  children,
}: MobileChatDrawerProps): ReactElement | null {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      const activeElement = document.activeElement;
      const activeDialog =
        activeElement instanceof Element
          ? activeElement.closest('[role="dialog"][aria-modal="true"]')
          : null;
      if (activeDialog && activeDialog !== panel) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(focusableSelector),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const outside = !panel.contains(activeElement) || activeElement === panel;
      if (event.shiftKey) {
        if (outside || activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (outside || activeElement === last) {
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

  const handleOverlayClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/40 md:hidden"
      onClick={handleOverlayClick}
    >
      <div
        ref={panelRef}
        id={drawerId}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="absolute left-0 top-0 h-full w-72 bg-canvas shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {children}
      </div>
    </div>
  );
}
