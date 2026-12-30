"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { register, clearError } from "@/store/authSlice";
import { connectPuter } from "@/lib/puter";
import { FlowixLogo } from "@/components/marketing/icons";
import ThemeToggle from "@/components/theme/ThemeToggle";
import LanguageToggle from "@/components/i18n/LanguageToggle";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/feedback/ToastProvider";

const inputClassName =
  "h-11 w-full rounded-md border border-hairline-strong bg-surface-card px-4 text-sm text-ink placeholder:text-muted-soft focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10";

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((s) => s.auth);
  const { t } = useI18n();
  const toast = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registered, setRegistered] = useState(false);
  const [connectingPuter, setConnectingPuter] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = await dispatch(
      register({ firstName, lastName, email, password }),
    );
    if (register.fulfilled.match(result)) {
      setRegistered(true);
    }
  };

  const handleConnectPuter = async () => {
    setConnectingPuter(true);
    try {
      await connectPuter();
      router.push("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("auth.errors.connectPuter"),
      );
    } finally {
      setConnectingPuter(false);
    }
  };

  const skipPuter = () => {
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <FlowixLogo />
          <span className="text-display text-base font-semibold text-ink">
            Flowix
          </span>
        </Link>

        <div className="rounded-lg border border-hairline-strong bg-surface-card p-8">
          {registered ? (
            <div className="text-center">
              <h1 className="text-display text-[1.5rem] text-ink">
                {t("auth.register.createdTitle")}
              </h1>
              <p className="mt-1 text-sm text-body">
                {t("auth.register.createdSubtitle")}
              </p>

              <button
                type="button"
                onClick={handleConnectPuter}
                disabled={connectingPuter}
                className="btn-primary mt-6 w-full disabled:opacity-50"
              >
                {connectingPuter
                  ? t("auth.register.connectingPuter")
                  : t("auth.register.connectPuter")}
              </button>

              <button
                type="button"
                onClick={skipPuter}
                className="mt-3 w-full text-sm text-muted hover:text-ink cursor-pointer"
              >
                {t("auth.register.skip")}
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-display text-[1.5rem] text-ink">
                {t("auth.register.title")}
              </h1>
              <p className="mt-1 text-sm text-body">
                {t("auth.register.subtitle")}
              </p>

              {error && (
                <div className="mt-4 flex items-start justify-between gap-2 rounded-md border border-semantic-error bg-canvas-soft p-3 text-sm text-ink">
                  <span>{error}</span>
                  <button
                    onClick={() => dispatch(clearError())}
                    className="font-semibold text-muted hover:text-ink cursor-pointer"
                    aria-label={t("auth.closeAlert")}
                  >
                    &times;
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor="register-first-name"
                      className="mb-1 block text-sm font-medium text-ink"
                    >
                      {t("auth.register.firstName")}
                    </label>
                    <input
                      id="register-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="register-last-name"
                      className="mb-1 block text-sm font-medium text-ink"
                    >
                      {t("auth.register.lastName")}
                    </label>
                    <input
                      id="register-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="mb-1 block text-sm font-medium text-ink"
                  >
                    {t("auth.login.email")}
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClassName}
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-password"
                    className="mb-1 block text-sm font-medium text-ink"
                  >
                    {t("auth.register.password")}
                  </label>
                  <input
                    id="register-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClassName}
                    placeholder={t("auth.register.passwordPlaceholder")}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {loading
                    ? t("auth.register.submitting")
                    : t("auth.register.submit")}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-body">
                {t("auth.register.haveAccount")}{" "}
                <Link href="/signin" className="text-link hover:underline">
                  {t("auth.register.loginLink")}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
