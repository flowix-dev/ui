"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactElement, ReactNode } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

export type ConfirmVariant = "default" | "danger";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

interface PendingConfirm {
  id: number;
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const pendingRef = useRef<PendingConfirm | null>(null);
  const idRef = useRef(0);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve) => {
      const previous = pendingRef.current;
      const next: PendingConfirm = {
        id: (idRef.current += 1),
        options,
        resolve,
      };
      pendingRef.current = next;
      setPending(next);
      if (previous) {
        previous.resolve(false);
      }
    });
  }, []);

  const handleResolve = useCallback((confirmed: boolean): void => {
    const current = pendingRef.current;
    if (!current) {
      return;
    }
    pendingRef.current = null;
    setPending(null);
    current.resolve(confirmed);
  }, []);

  useEffect(() => {
    return () => {
      const current = pendingRef.current;
      if (current) {
        pendingRef.current = null;
        current.resolve(false);
      }
    };
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmDialog
          key={pending.id}
          options={pending.options}
          onResolve={handleResolve}
        />
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return context;
}
