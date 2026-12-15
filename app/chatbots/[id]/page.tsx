"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import EntityStatePanel from "@/components/layout/EntityStatePanel";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatWindow from "@/components/chat/ChatWindow";
import { useChatStreamSender } from "@/components/chat/useChatStreamSender";
import { useChatDeletion } from "@/components/chat/useChatDeletion";
import { chatbotsApi } from "@/lib/api";
import { Chatbot } from "@/lib/types";
import { useEntityLoader } from "@/lib/useEntityLoader";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useChatUrl } from "@/lib/useChatUrl";
import { store } from "@/store";
import {
  clearCurrentChat,
  createChat,
  discardStreaming,
  fetchChat,
  fetchChats,
  fetchModels,
  selectChat,
} from "@/store/chatSlice";

export default function ChatbotChatPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const chatbotId = params.id as string;

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const loadChatbot = useCallback(
    (id: string) =>
      chatbotsApi.get(id).then(({ data }) => data.chatbot as Chatbot),
    [],
  );
  const {
    entity: chatbot,
    status: entityStatus,
    error: entityError,
    retry: reloadEntity,
  } = useEntityLoader(chatbotId, loadChatbot);

  const {
    chats,
    currentChatId,
    currentChat,
    messages,
    models,
    loading,
    sending,
    streaming,
    streamingText,
    streamingToolCalls,
    error,
    chatsError,
  } = useAppSelector((s) => s.chat);

  const {
    liveMessage,
    handleSend: sendMessage,
    handleStop,
  } = useChatStreamSender({ chatId: currentChatId });

  useEffect(() => {
    dispatch(clearCurrentChat());
  }, [chatbotId, dispatch]);

  useEffect(() => {
    dispatch(fetchChats());
    dispatch(fetchModels());
  }, [dispatch]);

  const chatbotChats = useMemo(
    () => chats.filter((chat) => chat.chatbotId === chatbotId),
    [chats, chatbotId],
  );
  const chatbotChatIds = useMemo(
    () => chatbotChats.map((chat) => chat._id),
    [chatbotChats],
  );

  const handleSelectChat = useCallback(
    (chatId: string) => {
      if (chatId !== currentChatId) {
        dispatch(discardStreaming());
      }
      dispatch(selectChat(chatId));
      dispatch(fetchChat(chatId));
      setMobileSidebarOpen(false);
    },
    [currentChatId, dispatch],
  );

  useChatUrl({
    currentChatId,
    chatIds: chatbotChatIds,
    enabled: entityStatus === "ready" && !loading && chatbotChats.length > 0,
    onSelect: handleSelectChat,
  });

  useEffect(() => {
    if (entityStatus !== "ready" || chatbotChats.length === 0) {
      return;
    }
    const activeChatId = store.getState().chat.currentChatId;
    if (
      activeChatId &&
      chatbotChats.some((chat) => chat._id === activeChatId)
    ) {
      return;
    }
    const first = chatbotChats[0];
    dispatch(selectChat(first._id));
    dispatch(fetchChat(first._id));
  }, [chatbotChats, dispatch, entityStatus]);

  const handleCreateChat = useCallback(async () => {
    if (entityStatus !== "ready") {
      return;
    }
    const result = await dispatch(createChat({ chatbotId }));
    if (createChat.fulfilled.match(result)) {
      dispatch(discardStreaming());
      dispatch(fetchChat(result.payload._id));
      setMobileSidebarOpen(false);
    }
  }, [chatbotId, dispatch, entityStatus]);

  const handleDeleteChat = useChatDeletion();

  const handleSend = useCallback(
    async (content: string, fileIds: string[]) => {
      if (entityStatus !== "ready") {
        return;
      }
      await sendMessage(content, fileIds);
    },
    [entityStatus, sendMessage],
  );

  const sidebar = (
    <ChatSidebar
      chats={chatbotChats}
      activeChatId={currentChatId}
      loading={loading}
      error={chatsError}
      onSelect={handleSelectChat}
      onCreate={handleCreateChat}
      onDelete={handleDeleteChat}
      onRetry={() => dispatch(fetchChats())}
    />
  );

  return (
    <AuthGuard>
      <Navbar />
      <div className="flex h-[calc(100vh-112px)] flex-col md:h-[calc(100vh-56px)]">
        <header className="flex shrink-0 items-center gap-3 border-b border-hairline-strong bg-surface-card px-4 py-2.5">
          <button
            onClick={() => router.push("/chatbots")}
            className="cursor-pointer text-sm text-link hover:underline"
          >
            {t("chatbots.detail.back")}
          </button>
          <span className="text-muted">/</span>
          <h1 className="truncate text-display text-base text-ink">
            {chatbot?.name ?? t("chatbots.detail.fallbackName")}
          </h1>
          {entityStatus === "ready" && (
            <button
              onClick={() => setMobileSidebarOpen((v) => !v)}
              className="ml-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-body hover:bg-surface-strong md:hidden"
              title={t("chatbots.detail.chatsList")}
              aria-label={t("chatbots.detail.chatsList")}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            </button>
          )}
        </header>

        {entityStatus === "ready" ? (
          <div className="flex min-h-0 flex-1">
            <aside className="hidden w-64 shrink-0 border-r border-hairline-strong bg-canvas-soft md:block">
              {sidebar}
            </aside>

            {mobileSidebarOpen && (
              <div
                className="fixed inset-0 z-40 bg-black/40 md:hidden"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <div
                  className="absolute left-0 top-0 h-full w-72 bg-canvas shadow-xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  {sidebar}
                </div>
              </div>
            )}

            <main className="min-w-0 flex-1">
              <ChatWindow
                chat={currentChat}
                messages={messages}
                models={models}
                sending={sending}
                streaming={streaming}
                streamingText={streamingText}
                streamingToolCalls={streamingToolCalls}
                error={error}
                liveMessage={liveMessage}
                disabled={entityStatus !== "ready"}
                hideModelSelector
                onSend={handleSend}
                onStop={handleStop}
                onModelChange={() => {}}
                onOpenSidebar={() => setMobileSidebarOpen(true)}
                onCreate={handleCreateChat}
              />
            </main>
          </div>
        ) : (
          <EntityStatePanel
            status={entityStatus}
            notFoundMessage={t("chatbots.detail.notFound")}
            loadErrorMessage={t("chatbots.detail.loadError")}
            serverMessage={entityError}
            backLabel={t("chatbots.detail.back")}
            backHref="/chatbots"
            onRetry={reloadEntity}
          />
        )}
      </div>
    </AuthGuard>
  );
}
