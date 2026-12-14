"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface MobileNavLinkProps {
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  variant: "bar" | "sheet";
  onNavigate?: () => void;
}

const focusRingClassName =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export function getBarItemClassName(active: boolean): string {
  return `flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition ${focusRingClassName} ${
    active ? "text-ink" : "text-muted"
  }`;
}

function getSheetItemClassName(active: boolean): string {
  return `flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-sm font-medium transition hover:bg-surface-strong ${focusRingClassName} ${
    active ? "text-ink" : "text-body"
  }`;
}

export default function MobileNavLink({
  href,
  label,
  icon,
  active,
  variant,
  onNavigate,
}: MobileNavLinkProps) {
  const className =
    variant === "bar"
      ? getBarItemClassName(active)
      : getSheetItemClassName(active);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {icon}
      <span
        className={variant === "bar" ? "max-w-full truncate" : "min-w-0 flex-1"}
      >
        {label}
      </span>
    </Link>
  );
}
