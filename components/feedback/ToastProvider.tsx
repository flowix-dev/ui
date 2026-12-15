"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactElement, ReactNode } from "react";
import { ToastViewport } from "./ToastViewport";
import type { ToastRecord, ToastVariant } from "./ToastItem";

export type { ToastVariant } from "./ToastItem";

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
}

type ToastDurationOptions = Pick<ToastOptions, "durationMs">;

export interface ToastApi {
  show: (options: ToastOptions) => string;
  success: (message: string, options?: ToastDurationOptions) => string;
  error: (message: string, options?: ToastDurationOptions) => string;
  info: (message: string, options?: ToastDurationOptions) => string;
  dismiss: (id: string) => void;
}

const DEFAULT_DURATION_MS = 5000;

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: string): void => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((options: ToastOptions): string => {
    idRef.current += 1;
    const id = `toast-${idRef.current}`;
    const toast: ToastRecord = {
      id,
      message: options.message,
      variant: options.variant ?? "info",
      durationMs: options.durationMs ?? DEFAULT_DURATION_MS,
    };
    setToasts((current) => [toast, ...current]);
    return id;
  }, []);

  const success = useCallback(
    (message: string, options?: ToastDurationOptions): string =>
      show({ message, variant: "success", durationMs: options?.durationMs }),
    [show],
  );

  const error = useCallback(
    (message: string, options?: ToastDurationOptions): string =>
      show({ message, variant: "error", durationMs: options?.durationMs }),
    [show],
  );

  const info = useCallback(
    (message: string, options?: ToastDurationOptions): string =>
      show({ message, variant: "info", durationMs: options?.durationMs }),
    [show],
  );

  const value = useMemo<ToastApi>(
    () => ({ show, success, error, info, dismiss }),
    [show, success, error, info, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
