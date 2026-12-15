"use client";

import { Chat, ChatMessage, ChatModel, ToolCall } from "@/lib/types";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import MessageList from "./MessageList";
import ChatComposer from "./ChatComposer";
import ChatLiveRegion from "./ChatLiveRegion";
import ModelSelector from "./ModelSelector";

interface ChatWindowProps {
  chat: Chat | null;
  messages: ChatMessage[];
  models: ChatModel[];
  sending: boolean;
  streaming: boolean;
  streamingText: string;
  streamingToolCalls: ToolCall[];
  error: string | null;
  liveMessage: string;
  sidebarOpen: boolean;
  sidebarControlsId: string;
  disabled?: boolean;
  hideModelSelector?: boolean;
  onSend: (content: string, fileIds: string[]) => void;
  onStop: () => void;
  onModelChange: (modelId: string) => void;
  onOpenSidebar: () => void;
  onCreate: () => void;
}

export default function ChatWindow({
  chat,
  messages,
  models,
  sending,
  streaming,
  streamingText,
  streamingToolCalls,
  error,
  liveMessage,
  sidebarOpen,
  sidebarControlsId,
  disabled = false,
  hideModelSelector = false,
  onSend,
  onStop,
  onModelChange,
  onOpenSidebar,
  onCreate,
}: ChatWindowProps) {
  const { t } = useI18n();

  return (
    <div className="flex h-full flex-col">
      <ChatLiveRegion text={liveMessage} />
      <header className="flex items-center justify-between gap-3 border-b border-hairline-strong bg-canvas px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label={t("chat.window.chatList")}
            aria-expanded={sidebarOpen}
            aria-controls={sidebarControlsId}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-body hover:bg-surface-strong hover:text-ink md:hidden cursor-pointer"
            title={t("chat.window.chatList")}
          >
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
              <path d="M4 6h16" />
              <path d="M4 12h16" />
              <path d="M4 18h16" />
            </svg>
          </button>
          <h1 className="truncate text-base font-semibold text-ink">
            {chat?.title ?? t("chat.window.titleFallback")}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {chat && !hideModelSelector && (
            <ModelSelector
              models={models}
              value={chat?.model ?? ""}
              onChange={onModelChange}
            />
          )}
        </div>
      </header>

      {!chat ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-xl text-on-primary">
            ✨
          </div>
          <h2 className="text-lg font-semibold text-ink">
            {t("chat.empty.createChat")}
          </h2>
          <p className="max-w-sm text-sm text-muted">{t("chat.empty.body")}</p>
          <button
            type="button"
            onClick={onCreate}
            disabled={disabled}
            className="btn-primary disabled:opacity-40"
          >
            {t("chat.sidebar.newChat")}
          </button>
        </div>
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className="mx-4 mt-3 rounded-lg bg-semantic-error/10 px-3 py-2 text-sm text-semantic-error"
            >
              {error}
            </div>
          )}

          <MessageList
            messages={messages}
            streaming={streaming}
            streamingText={streamingText}
            streamingToolCalls={streamingToolCalls}
          />

          <ChatComposer
            chatId={chat?._id ?? ""}
            disabled={!chat || disabled}
            streaming={sending}
            onSend={onSend}
            onStop={onStop}
          />
        </>
      )}
    </div>
  );
}
