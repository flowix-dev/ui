"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const THROTTLE_MS = 1000;

export interface ChatLiveRegionController {
  text: string;
  announce: (message: string) => void;
  pushStreamingText: (value: string) => void;
  clearPending: () => void;
  reset: () => void;
}

export function useChatLiveRegion(): ChatLiveRegionController {
  const [text, setText] = useState("");
  const pendingRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearPending = useCallback((): void => {
    clearTimer();
    pendingRef.current = null;
  }, [clearTimer]);

  const announce = useCallback(
    (message: string): void => {
      clearPending();
      setText(message);
    },
    [clearPending],
  );

  const reset = useCallback((): void => {
    clearPending();
    setText("");
  }, [clearPending]);

  const pushStreamingText = useCallback((value: string): void => {
    if (!value) {
      return;
    }
    pendingRef.current = value;
    if (timerRef.current !== null) {
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) {
        setText(pending);
      }
    }, THROTTLE_MS);
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      pendingRef.current = null;
    };
  }, [clearTimer]);

  return { text, announce, pushStreamingText, clearPending, reset };
}
