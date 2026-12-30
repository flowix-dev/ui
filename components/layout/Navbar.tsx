"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import MobileNav from "./MobileNav";
import { isNavActive } from "./mobileNavItems";
import PuterUsageBadge from "./PuterUsageBadge";
import ThemeToggle from "@/components/theme/ThemeToggle";
import LanguageToggle from "@/components/i18n/LanguageToggle";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import { logout } from "@/store/authSlice";

const NAV_LINKS = [
  { href: "/dashboard", key: "nav.links.dashboard" },
  { href: "/workflows", key: "nav.links.workflows" },
  { href: "/assistants", key: "nav.links.assistants" },
  { href: "/chatbots", key: "nav.links.chatbots" },
  { href: "/chat", key: "nav.links.chat" },
  { href: "/executions", key: "nav.links.executions" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((s) => s.auth);
  const { dirty } = useAppSelector((s) => s.workflow);
  const { t } = useI18n();
  const confirm = useConfirm();

  const handleLogout = async (): Promise<void> => {
    if (dirty) {
      const confirmed = await confirm({
        title: t("workflows.editor.unsavedChanges"),
        message: t("workflows.editor.unsavedConfirm"),
        confirmLabel: t("common.feedback.leave"),
        variant: "danger",
      });
      if (!confirmed) {
        return;
      }
    }
    await dispatch(logout());
    router.push("/signin");
  };

  return (
    <>
      <nav className="border-b border-hairline bg-canvas">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-display text-base font-semibold text-ink"
            >
              {t("common.appName")}
            </Link>
            <div className="hidden items-center gap-6 md:flex">
              {NAV_LINKS.map((link) => {
                const active = isNavActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative text-sm hover:text-ink ${
                      active
                        ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-[0.0625rem] after:h-0.5 after:bg-primary"
                        : "font-medium text-body"
                    }`}
                  >
                    {t(link.key)}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <LanguageToggle />
            <ThemeToggle />
            <Link
              href="/profile"
              className="hidden text-sm text-muted hover:text-ink sm:inline"
            >
              {user?.firstName} {user?.lastName}
            </Link>
            <PuterUsageBadge />
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-body hover:text-ink cursor-pointer"
            >
              {t("nav.signOut")}
            </button>
          </div>
        </div>
      </nav>
      <MobileNav />
    </>
  );
}
