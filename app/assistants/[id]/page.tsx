"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import EntityStatePanel from "@/components/layout/EntityStatePanel";
import ChatSidebar from "@/components/chat/ChatSidebar";
import MobileChatDrawer from "@/components/chat/MobileChatDrawer";
import ChatWindow from "@/components/chat/ChatWindow";
import { useChatStreamSender } from "@/components/chat/useChatStreamSender";
import { useChatDeletion } from "@/components/chat/useChatDeletion";
import { assistantsApi } from "@/lib/api";
import { Assistant } from "@/lib/types";
import { useEntityLoader } from "@/lib/useEntityLoader";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useChatUrl } from "@/lib/useChatUrl";
import { useMobileChatDrawer } from "@/lib/useMobileChatDrawer";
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

export default function AssistantChatPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const assistantId = params.id as string;

  const {
    open: mobileSidebarOpen,
    openDrawer,
    closeDrawer,
    drawerId,
  } = useMobileChatDrawer();

  const loadAssistant = useCallback(
    (id: string) =>
      assistantsApi.get(id).then(({ data }) => data.assistant as Assistant),
    [],
  );
  const {
    entity: assistant,
    status: entityStatus,
    error: entityError,
    retry: reloadEntity,
  } = useEntityLoader(assistantId, loadAssistant);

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
  }, [assistantId, dispatch]);

  useEffect(() => {
    dispatch(fetchChats());
    dispatch(fetchModels());
  }, [dispatch]);

  const assistantChats = useMemo(
    () => chats.filter((chat) => chat.assistantId === assistantId),
    [chats, assistantId],
  );
  const assistantChatIds = useMemo(
    () => assistantChats.map((chat) => chat._id),
    [assistantChats],
  );

  const handleSelectChat = useCallback(
    (chatId: string) => {
      if (chatId !== currentChatId) {
        dispatch(discardStreaming());
      }
      dispatch(selectChat(chatId));
      dispatch(fetchChat(chatId));
      closeDrawer();
    },
    [closeDrawer, currentChatId, dispatch],
  );

  useChatUrl({
    currentChatId,
    chatIds: assistantChatIds,
    enabled: entityStatus === "ready" && !loading && assistantChats.length > 0,
    scopeKey: assistantId,
    onSelect: handleSelectChat,
  });

  useEffect(() => {
    if (entityStatus !== "ready" || assistantChats.length === 0) {
      return;
    }
    const activeChatId = store.getState().chat.currentChatId;
    if (
      activeChatId &&
      assistantChats.some((chat) => chat._id === activeChatId)
    ) {
      return;
    }
    const first = assistantChats[0];
    dispatch(selectChat(first._id));
    dispatch(fetchChat(first._id));
  }, [assistantChats, dispatch, entityStatus]);

  const handleCreateChat = useCallback(async () => {
    if (entityStatus !== "ready") {
      return;
    }
    const result = await dispatch(createChat({ assistantId }));
    if (createChat.fulfilled.match(result)) {
      dispatch(discardStreaming());
      dispatch(fetchChat(result.payload._id));
      closeDrawer();
    }
  }, [assistantId, closeDrawer, dispatch, entityStatus]);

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
      chats={assistantChats}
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
            onClick={() => router.push("/assistants")}
            className="cursor-pointer text-sm text-link hover:underline"
          >
            {t("assistants.detail.back")}
          </button>
          <span className="text-muted">/</span>
          <h1 className="truncate text-display text-base text-ink">
            {assistant?.name ?? t("assistants.detail.fallback")}
          </h1>
          {entityStatus === "ready" && (
            <button
              onClick={openDrawer}
              aria-expanded={mobileSidebarOpen}
              aria-controls={drawerId}
              className="ml-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-body hover:bg-surface-strong md:hidden"
              title={t("chat.window.chatList")}
              aria-label={t("chat.window.chatList")}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
                aria-hidden="true"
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

            <MobileChatDrawer
              open={mobileSidebarOpen}
              onClose={closeDrawer}
              drawerId={drawerId}
              label={t("chat.window.chatList")}
            >
              {sidebar}
            </MobileChatDrawer>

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
                sidebarOpen={mobileSidebarOpen}
                sidebarControlsId={drawerId}
                disabled={entityStatus !== "ready"}
                hideModelSelector
                onSend={handleSend}
                onStop={handleStop}
                onModelChange={() => {}}
                onOpenSidebar={openDrawer}
                onCreate={handleCreateChat}
              />
            </main>
          </div>
        ) : (
          <EntityStatePanel
            status={entityStatus}
            notFoundMessage={t("assistants.detail.notFound")}
            loadErrorMessage={t("assistants.detail.loadError")}
            serverMessage={entityError}
            backLabel={t("assistants.detail.back")}
            backHref="/assistants"
            onRetry={reloadEntity}
          />
        )}
      </div>
    </AuthGuard>
  );
}
