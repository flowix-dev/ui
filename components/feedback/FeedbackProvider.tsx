"use client";

import type { ReactElement, ReactNode } from "react";
import { ToastProvider } from "./ToastProvider";
import { ConfirmProvider } from "./ConfirmProvider";

export function FeedbackProvider({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return (
    <ToastProvider>
      <ConfirmProvider>{children}</ConfirmProvider>
    </ToastProvider>
  );
}
