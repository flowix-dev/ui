import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import AppProvider from "@/components/AppProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  normalizeLanguage,
} from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/messages";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const language =
    normalizeLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value) ??
    DEFAULT_LANGUAGE;
  const common = dictionaries[language].common as {
    meta: { title: string; description: string };
  };
  return {
    title: common.meta.title,
    description: common.meta.description,
  };
}

const THEME_INIT = `(function(){try{var t=localStorage.getItem("flowix-theme");var dark=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(dark){document.documentElement.classList.add("dark")}else{document.documentElement.classList.remove("dark")}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLanguage =
    normalizeLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value) ??
    DEFAULT_LANGUAGE;
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={initialLanguage} suppressHydrationWarning>
      <head>
        <script
          id="theme-init"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: THEME_INIT }}
        />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <LanguageProvider initialLanguage={initialLanguage}>
          <ThemeProvider>
            <AppProvider>{children}</AppProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
