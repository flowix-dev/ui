"use client";

import { useEffect, useRef } from "react";

interface UnsavedChangesGuardOptions {
  confirm: () => Promise<boolean>;
  navigate: (href: string) => void;
}

function findNavigableLink(
  target: EventTarget | null,
): HTMLAnchorElement | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const anchor = target.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) {
    return null;
  }
  if (anchor.origin !== window.location.origin) {
    return null;
  }
  if (anchor.target && anchor.target !== "_self") {
    return null;
  }
  if (anchor.hasAttribute("download")) {
    return null;
  }
  if (anchor.pathname === window.location.pathname) {
    return null;
  }
  return anchor;
}

export function useUnsavedChangesGuard(
  dirty: boolean,
  { confirm, navigate }: UnsavedChangesGuardOptions,
): void {
  const confirmRef = useRef(confirm);
  const navigateRef = useRef(navigate);
  const pendingRef = useRef(false);

  useEffect(() => {
    confirmRef.current = confirm;
    navigateRef.current = navigate;
  }, [confirm, navigate]);

  useEffect(() => {
    if (!dirty) {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) {
      return;
    }
    const handleClick = (event: MouseEvent): void => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = findNavigableLink(event.target);
      if (!anchor) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (pendingRef.current) {
        return;
      }
      pendingRef.current = true;
      const href = `${anchor.pathname}${anchor.search}${anchor.hash}`;
      const run = async (): Promise<void> => {
        try {
          if (await confirmRef.current()) {
            navigateRef.current(href);
          }
        } finally {
          pendingRef.current = false;
        }
      };
      void run();
    };
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [dirty]);
}
