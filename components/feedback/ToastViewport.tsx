"use client";

import type { ReactElement } from "react";
import { ToastItem } from "./ToastItem";
import type { ToastRecord } from "./ToastItem";

interface ToastViewportProps {
  toasts: ToastRecord[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({
  toasts,
  onDismiss,
}: ToastViewportProps): ReactElement {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex max-h-[calc(100vh-2rem)] flex-col gap-2 overflow-y-auto p-4 sm:inset-x-auto sm:right-0 sm:w-96">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
