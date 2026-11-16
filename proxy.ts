import { NextRequest, NextResponse } from "next/server";
import {
  LANGUAGE_COOKIE,
  detectLanguageFromHeader,
  isLanguage,
} from "./lib/i18n/config";

export function proxy(request: NextRequest) {
  const existing = request.cookies.get(LANGUAGE_COOKIE)?.value;
  if (isLanguage(existing)) {
    return NextResponse.next();
  }

  const language = detectLanguageFromHeader(
    request.headers.get("accept-language"),
  );
  const headers = new Headers(request.headers);
  const cookieHeader = headers.get("cookie");
  headers.set(
    "cookie",
    cookieHeader
      ? `${cookieHeader}; ${LANGUAGE_COOKIE}=${language}`
      : `${LANGUAGE_COOKIE}=${language}`,
  );

  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(LANGUAGE_COOKIE, language, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf)$).*)",
  ],
};
