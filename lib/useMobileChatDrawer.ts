"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DESKTOP_MEDIA_QUERY } from "./useMediaQuery";

export interface MobileChatDrawerState {
  open: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  drawerId: string;
}

export function useMobileChatDrawer(): MobileChatDrawerState {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const openDrawer = useCallback((): void => {
    triggerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setOpen(true);
  }, []);

  const closeDrawer = useCallback((): void => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (!wasOpenRef.current) {
      return;
    }
    wasOpenRef.current = false;
    const trigger = triggerRef.current;
    triggerRef.current = null;
    if (trigger && trigger.isConnected && trigger.getClientRects().length > 0) {
      trigger.focus();
      return;
    }
    const main = document.querySelector<HTMLElement>("main");
    if (main) {
      if (!main.hasAttribute("tabindex")) {
        main.setAttribute("tabindex", "-1");
      }
      main.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent): void => {
      if (event.matches) {
        setOpen(false);
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  return { open, openDrawer, closeDrawer, drawerId };
}
