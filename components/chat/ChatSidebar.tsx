"use client";

import ListErrorState from "@/components/layout/ListErrorState";
import { Chat } from "@/lib/types";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import type { Language } from "@/lib/i18n/config";

interface ChatSidebarProps {
  chats: Chat[];
  activeChatId: string | null;
  loading: boolean;
  error: string | null;
  onSelect: (chatId: string) => void;
  onCreate: () => void;
  onDelete: (chatId: string) => void;
  onRetry: () => void;
}

function timeLabel(
  date: string,
  t: (key: string, params?: Record<string, string | number>) => string,
  language: Language,
): string {
  const value = new Date(date).getTime();
  const diff = Date.now() - value;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) {
    return t("chat.sidebar.now");
  }
  if (minutes < 60) {
    return t("chat.sidebar.minutesAgo", { minutes });
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return t("chat.sidebar.hoursAgo", { hours });
  }
  return new Date(date).toLocaleDateString(language);
}

export default function ChatSidebar({
  chats,
  activeChatId,
  loading,
  error,
  onSelect,
  onCreate,
  onDelete,
  onRetry,
}: ChatSidebarProps) {
  const { t, language } = useI18n();
  const confirm = useConfirm();

  const handleDelete = async (chatId: string): Promise<void> => {
    const confirmed = await confirm({
      title: t("chat.sidebar.deleteTitle"),
      message: t("chat.sidebar.confirmDelete"),
      confirmLabel: t("common.actions.delete"),
      variant: "danger",
    });
    if (!confirmed) {
      return;
    }
    onDelete(chatId);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <button onClick={onCreate} className="btn-primary w-full">
          {t("chat.sidebar.newChat")}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <p className="px-2 py-4 text-center text-sm text-muted">
            {t("common.actions.loading")}
          </p>
        ) : error ? (
          <ListErrorState onRetry={onRetry} />
        ) : chats.length === 0 ? (
          <p className="px-2 py-4 text-center text-sm text-muted">
            {t("chat.sidebar.empty")}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {chats.map((chat) => {
              const active = chat._id === activeChatId;
              return (
                <li
                  key={chat._id}
                  className={`group relative flex items-center justify-between rounded-lg px-3 py-2 ${
                    active ? "bg-surface-strong" : "hover:bg-surface-strong"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(chat._id)}
                    aria-current={active ? "true" : undefined}
                    className="min-w-0 flex-1 cursor-pointer text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-primary/40"
                  >
                    <span className="block truncate text-sm font-medium text-ink">
                      {chat.title}
                    </span>
                    <span className="block text-[0.6875rem] text-muted">
                      {timeLabel(chat.updatedAt, t, language)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleDelete(chat._id);
                    }}
                    className="relative z-10 ml-2 shrink-0 cursor-pointer rounded p-1 text-muted opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 hover:text-semantic-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    title={t("chat.sidebar.deleteTitle")}
                    aria-label={t("chat.sidebar.deleteNamed", {
                      title: chat.title,
                    })}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
