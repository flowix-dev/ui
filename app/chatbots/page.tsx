"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import ListErrorState from "@/components/layout/ListErrorState";
import ChatbotForm from "@/components/chatbots/ChatbotForm";
import EmbedSnippet from "@/components/chatbots/EmbedSnippet";
import { chatbotsApi, modelApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import { Chatbot, ChatModel } from "@/lib/types";

export default function ChatbotsPage() {
  const router = useRouter();
  const { t } = useI18n();
  const confirm = useConfirm();
  const toast = useToast();
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [models, setModels] = useState<ChatModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Chatbot | null>(null);
  const [creating, setCreating] = useState(false);
  const [viewingSnippet, setViewingSnippet] = useState<Chatbot | null>(null);

  const load = useCallback(() => {
    return Promise.all([chatbotsApi.list(), modelApi.list()])
      .then(([c, m]) => {
        setChatbots(c.data.chatbots);
        setModels(m.data.models);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => setLoading(false));
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    void load();
  }, [load]);

  const patchPublicToken = useCallback(
    (chatbotId: string, publicToken: string): void => {
      setChatbots((current) =>
        current.map((chatbot) =>
          chatbot._id === chatbotId ? { ...chatbot, publicToken } : chatbot,
        ),
      );
      setViewingSnippet((current) =>
        current && current._id === chatbotId
          ? { ...current, publicToken }
          : current,
      );
    },
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (chatbot: Chatbot): Promise<void> => {
    const confirmed = await confirm({
      title: t("chatbots.list.deleteTitle"),
      message: t("chatbots.list.confirmDelete", { name: chatbot.name }),
      confirmLabel: t("common.actions.delete"),
      variant: "danger",
    });
    if (!confirmed) {
      return;
    }
    try {
      await chatbotsApi.delete(chatbot._id);
      toast.success(t("chatbots.list.deleted"));
      load();
    } catch {
      toast.error(t("chatbots.list.deleteError"));
    }
  };

  const showForm = creating || editing !== null;
  const initial = creating ? null : editing;

  return (
    <AuthGuard>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:px-6 md:pb-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-display text-2xl text-ink">
              {t("chatbots.list.title")}
            </h1>
            <div className="mt-3 w-16 flow-line" aria-hidden="true" />
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setCreating(true);
            }}
            className="btn-primary"
          >
            {t("chatbots.list.new")}
          </button>
        </div>

        {showForm && (
          <div className="mb-6">
            <ChatbotForm
              key={initial ? initial._id : "new"}
              initial={initial}
              models={models}
              onSave={(chatbot) => {
                setCreating(false);
                setEditing(chatbot);
                load();
              }}
              onCancel={() => {
                setCreating(false);
                setEditing(null);
              }}
            />
          </div>
        )}

        {viewingSnippet && (
          <div className="mb-6">
            <EmbedSnippet
              chatbot={viewingSnippet}
              onTokenUpdated={(publicToken) =>
                patchPublicToken(viewingSnippet._id, publicToken)
              }
            />
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">
            {t("chatbots.list.loading")}
          </div>
        ) : error ? (
          <ListErrorState onRetry={retry} />
        ) : chatbots.length === 0 ? (
          !showForm && (
            <div className="rounded-lg border border-hairline-strong bg-surface-card py-12 text-center shadow-soft">
              <p className="mb-4 text-sm text-body">
                {t("chatbots.list.empty")}
              </p>
              <button
                onClick={() => {
                  setEditing(null);
                  setCreating(true);
                }}
                className="btn-primary"
              >
                {t("chatbots.list.emptyCta")}
              </button>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {chatbots.map((chatbot) => (
              <div
                key={chatbot._id}
                className="flex flex-col rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <h2 className="text-display text-base text-ink">
                    {chatbot.name}
                  </h2>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: chatbot.primaryColor }}
                    title={t("chatbots.list.widgetColor")}
                  />
                </div>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-body">
                  {chatbot.systemPrompt}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                  <span className="badge-pill">{chatbot.model}</span>
                  <span className="badge-pill">
                    {t(
                      chatbot.tools.length === 1
                        ? "chatbots.list.toolsCount.one"
                        : "chatbots.list.toolsCount.other",
                      { count: chatbot.tools.length },
                    )}
                  </span>
                  <span className="badge-pill">
                    {t(
                      chatbot.files.length === 1
                        ? "chatbots.list.filesCount.one"
                        : "chatbots.list.filesCount.other",
                      { count: chatbot.files.length },
                    )}
                  </span>
                  {chatbot.allowFileUpload && (
                    <span className="badge-pill">
                      {t("chatbots.list.acceptsFiles")}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-3 border-t border-hairline pt-3">
                  <button
                    onClick={() => router.push(`/chatbots/${chatbot._id}`)}
                    className="btn-primary"
                  >
                    {t("chatbots.list.test")}
                  </button>
                  <button
                    onClick={() => setViewingSnippet(chatbot)}
                    className="btn-secondary"
                  >
                    {t("chatbots.list.code")}
                  </button>
                  <button
                    onClick={() => {
                      setCreating(false);
                      setEditing(chatbot);
                    }}
                    className="btn-secondary"
                  >
                    {t("common.actions.edit")}
                  </button>
                  <button
                    onClick={() => handleDelete(chatbot)}
                    className="ml-auto text-sm text-semantic-error hover:underline cursor-pointer"
                  >
                    {t("common.actions.delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
