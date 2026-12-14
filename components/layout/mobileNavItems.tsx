import type { ReactNode } from "react";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: ReactNode;
}

function navIcon(children: ReactNode): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function isNavActive(pathname: string | null, href: string): boolean {
  return pathname === href || (pathname?.startsWith(`${href}/`) ?? false);
}

export const PRIMARY_LINKS: NavItem[] = [
  {
    href: "/dashboard",
    labelKey: "nav.mobile.home",
    icon: navIcon(
      <>
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M9 22V12h6v10" />
      </>,
    ),
  },
  {
    href: "/workflows",
    labelKey: "nav.mobile.workflows",
    icon: navIcon(
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M10 6.5h4a2 2 0 0 1 2 2v3.5" />
        <path d="M14 17.5h-4" />
      </>,
    ),
  },
  {
    href: "/assistants",
    labelKey: "nav.mobile.assistants",
    icon: navIcon(
      <>
        <path d="M15 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" />
        <path d="M5 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" />
        <path d="M5 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" />
        <path d="M9 7h10" />
        <path d="M9 19h10" />
        <path d="M9 13h10" />
      </>,
    ),
  },
  {
    href: "/chat",
    labelKey: "nav.mobile.chat",
    icon: navIcon(<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />),
  },
];

export const SECONDARY_LINKS: NavItem[] = [
  {
    href: "/chatbots",
    labelKey: "nav.mobile.chatbots",
    icon: navIcon(
      <>
        <rect x="3" y="11" width="18" height="10" rx="2" />
        <circle cx="12" cy="5" r="2" />
        <path d="M12 7v4" />
        <path d="M8 16h.01" />
        <path d="M16 16h.01" />
      </>,
    ),
  },
  {
    href: "/executions",
    labelKey: "nav.mobile.executions",
    icon: navIcon(
      <>
        <path d="M8 6h13" />
        <path d="M8 12h13" />
        <path d="M8 18h13" />
        <path d="M3 6h.01" />
        <path d="M3 12h.01" />
        <path d="M3 18h.01" />
      </>,
    ),
  },
  {
    href: "/profile",
    labelKey: "nav.mobile.profile",
    icon: navIcon(
      <>
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>,
    ),
  },
];

export const MORE_ICON: ReactNode = navIcon(
  <>
    <path d="M5 12h.01" />
    <path d="M12 12h.01" />
    <path d="M19 12h.01" />
  </>,
);
