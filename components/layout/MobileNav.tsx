"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/theme/ThemeToggle";
import LanguageToggle from "@/components/i18n/LanguageToggle";
import MobileNavLink, { getBarItemClassName } from "./MobileNavLink";
import MobileNavMoreSheet from "./MobileNavMoreSheet";
import {
  MORE_ICON,
  PRIMARY_LINKS,
  SECONDARY_LINKS,
  isNavActive,
} from "./mobileNavItems";
import { useI18n } from "@/lib/i18n/LanguageProvider";

export default function MobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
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

  const handleClose = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  const secondaryActive = SECONDARY_LINKS.some((link) =>
    isNavActive(pathname, link.href),
  );

  return (
    <>
      <nav
        aria-label={t("nav.mobile.primaryLabel")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline-strong bg-canvas md:hidden"
      >
        <div className="mx-auto flex h-14 max-w-lg items-stretch">
          {PRIMARY_LINKS.map((link) => (
            <MobileNavLink
              key={link.href}
              href={link.href}
              label={t(link.labelKey)}
              icon={link.icon}
              active={isNavActive(pathname, link.href)}
              variant="bar"
            />
          ))}
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="mobile-more-sheet"
            aria-current={secondaryActive ? "true" : undefined}
            onClick={() => setOpen((current) => !current)}
            className={`${getBarItemClassName(secondaryActive)} cursor-pointer`}
          >
            {MORE_ICON}
            <span className="max-w-full truncate">{t("nav.mobile.more")}</span>
          </button>
        </div>
      </nav>
      <MobileNavMoreSheet open={open} onClose={handleClose} />
      <div className="fixed bottom-[4.5rem] right-4 z-30 flex items-center gap-2 md:hidden">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </>
  );
}
