"use client";

import { useState, useSyncExternalStore } from "react";
import type { ReactElement } from "react";
import { Chatbot } from "@/lib/types";
import { chatbotsApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";

interface EmbedSnippetProps {
  chatbot: Chatbot;
  onTokenUpdated: (publicToken: string) => void;
}

interface RegeneratedToken {
  chatbotId: string;
  sourceToken: string;
  token: string;
}

const CONFIGURED_API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ?? "";

const subscribeToOrigin = (): (() => void) => () => undefined;

function getOriginApiBase(): string {
  return `${window.location.origin}/api`;
}

function getServerApiBase(): null {
  return null;
}

export default function EmbedSnippet({
  chatbot,
  onTokenUpdated,
}: EmbedSnippetProps): ReactElement {
  const { t } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenerated, setRegenerated] = useState<RegeneratedToken | null>(null);
  const originApiBase = useSyncExternalStore<string | null>(
    subscribeToOrigin,
    getOriginApiBase,
    getServerApiBase,
  );

  const publicToken =
    regenerated &&
    regenerated.chatbotId === chatbot._id &&
    regenerated.sourceToken === chatbot.publicToken
      ? regenerated.token
      : chatbot.publicToken;
  const apiBase = CONFIGURED_API_BASE || originApiBase;
  const snippet = apiBase
    ? `<script src="${apiBase}/chatbots/${chatbot._id}/embed.js" data-token="${publicToken}" data-chatbot="${chatbot._id}" async></script>`
    : null;

  const copy = async () => {
    if (!snippet) {
      return;
    }
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("chatbots.embed.copyError"));
    }
  };

  const handleRegenerate = async () => {
    const confirmed = await confirm({
      title: t("chatbots.embed.regenerateToken"),
      message: t("chatbots.embed.confirmRegenerate"),
      confirmLabel: t("common.actions.regenerate"),
      variant: "danger",
    });
    if (!confirmed) {
      return;
    }
    setRegenerating(true);
    try {
      const { data } = await chatbotsApi.regenerateToken(chatbot._id);
      setRegenerated({
        chatbotId: chatbot._id,
        sourceToken: chatbot.publicToken,
        token: data.publicToken,
      });
      onTokenUpdated(data.publicToken);
      toast.success(t("chatbots.embed.regenerated"));
    } catch {
      toast.error(t("chatbots.embed.regenerateError"));
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-display text-sm font-semibold text-ink">
          {t("chatbots.embed.title")}
        </h3>
        <button
          onClick={copy}
          disabled={!snippet}
          className="btn-secondary disabled:opacity-50"
        >
          {copied ? t("common.actions.copied") : t("common.actions.copy")}
        </button>
      </div>

      {snippet && (
        <pre className="max-h-40 overflow-y-auto rounded-md bg-surface-dark p-3 text-xs text-on-dark">
          <code>{snippet}</code>
        </pre>
      )}

      <p className="mt-3 text-xs text-muted">
        {t("chatbots.embed.instructionsBefore")}{" "}
        <code className="rounded bg-surface-strong px-1">&lt;/body&gt;</code>{" "}
        {t("chatbots.embed.instructionsAfter")}
      </p>

      <div className="mt-4 flex items-center gap-3 border-t border-hairline pt-3">
        <span className="text-xs text-muted">
          {t("chatbots.embed.publicToken")}{" "}
          <code className="rounded bg-surface-strong px-1 font-mono">
            {publicToken.slice(0, 12)}…
          </code>
        </span>
        <button
          onClick={handleRegenerate}
          disabled={regenerating}
          className="ml-auto text-xs text-semantic-error hover:underline cursor-pointer"
        >
          {regenerating
            ? t("common.actions.regenerating")
            : t("chatbots.embed.regenerateToken")}
        </button>
      </div>
    </div>
  );
}
