import { NextRequest, NextResponse } from "next/server";
import { buildCsp, generateCspNonce } from "./lib/csp";
import {
  LANGUAGE_COOKIE,
  detectLanguageFromHeader,
  isLanguage,
  type Language,
} from "./lib/i18n/config";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/workflows",
  "/chat",
  "/chatbots",
  "/assistants",
  "/executions",
  "/profile",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function hasSessionCookie(request: NextRequest): boolean {
  const accessToken = request.cookies.get("accessToken")?.value;
  const refreshToken = request.cookies.get("refreshToken")?.value;
  return Boolean(accessToken || refreshToken);
}

export function proxy(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  const nonce = generateCspNonce();
  const csp = buildCsp(nonce);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);

  const existingLanguage = request.cookies.get(LANGUAGE_COOKIE)?.value;
  let languageToSet: Language | null = null;
  if (!isLanguage(existingLanguage)) {
    languageToSet = detectLanguageFromHeader(
      request.headers.get("accept-language"),
    );
    const cookieHeader = headers.get("cookie");
    headers.set(
      "cookie",
      cookieHeader
        ? `${cookieHeader}; ${LANGUAGE_COOKIE}=${languageToSet}`
        : `${LANGUAGE_COOKIE}=${languageToSet}`,
    );
  }

  const isUnauthenticatedProtected =
    isProtectedPath(request.nextUrl.pathname) && !hasSessionCookie(request);
  const response = isUnauthenticatedProtected
    ? NextResponse.redirect(new URL("/signin", request.url), 307)
    : NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", csp);

  if (languageToSet) {
    response.cookies.set(LANGUAGE_COOKIE, languageToSet, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf)$).*)",
  ],
};
