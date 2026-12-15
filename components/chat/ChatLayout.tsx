"use client";

import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useMobileChatDrawer } from "@/lib/useMobileChatDrawer";
import {
  createChat,
  discardStreaming,
  fetchChat,
  fetchChats,
  fetchModels,
  selectChat,
  setChatModel,
} from "@/store/chatSlice";
import { store } from "@/store";
import { useChatUrl } from "@/lib/useChatUrl";
import ChatSidebar from "./ChatSidebar";
import MobileChatDrawer from "./MobileChatDrawer";
import ChatWindow from "./ChatWindow";
import { useChatStreamSender } from "./useChatStreamSender";
import { useChatDeletion } from "./useChatDeletion";

export default function ChatLayout() {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const {
    open: mobileSidebarOpen,
    openDrawer,
    closeDrawer,
    drawerId,
  } = useMobileChatDrawer();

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
  } = useAppSelector((state) => state.chat);

  const generalChats = useMemo(
    () => chats.filter((chat) => !chat.assistantId && !chat.chatbotId),
    [chats],
  );
  const generalChatIds = useMemo(
    () => generalChats.map((chat) => chat._id),
    [generalChats],
  );

  const { liveMessage, handleSend, handleStop } = useChatStreamSender({
    chatId: currentChatId,
    appendOptimisticUserMessage: true,
  });

  const handleSelectChat = (chatId: string) => {
    if (chatId !== currentChatId) {
      dispatch(discardStreaming());
    }
    dispatch(selectChat(chatId));
    dispatch(fetchChat(chatId));
    closeDrawer();
  };

  useChatUrl({
    currentChatId,
    chatIds: generalChatIds,
    enabled: !loading && generalChats.length > 0,
    onSelect: handleSelectChat,
  });

  useEffect(() => {
    dispatch(fetchChats());
    dispatch(fetchModels());
  }, [dispatch]);

  useEffect(() => {
    if (loading || generalChats.length === 0) {
      return;
    }
    const activeChatId = store.getState().chat.currentChatId;
    if (
      activeChatId &&
      generalChats.some((chat) => chat._id === activeChatId)
    ) {
      return;
    }
    const first = generalChats[0];
    dispatch(selectChat(first._id));
    dispatch(fetchChat(first._id));
  }, [loading, generalChats, dispatch]);

  const handleCreateChat = async () => {
    const defaultModel = models[0]?.id;
    const result = await dispatch(createChat({ model: defaultModel }));
    if (createChat.fulfilled.match(result)) {
      dispatch(discardStreaming());
      dispatch(fetchChat(result.payload._id));
      closeDrawer();
    }
  };

  const handleDeleteChat = useChatDeletion();

  const handleModelChange = (modelId: string) => {
    if (!currentChatId) {
      return;
    }
    dispatch(setChatModel({ chatId: currentChatId, model: modelId }));
  };

  const sidebar = (
    <ChatSidebar
      chats={generalChats}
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
    <div className="flex h-[calc(100vh-112px)] md:h-[calc(100vh-56px)]">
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
          onSend={handleSend}
          onStop={handleStop}
          onModelChange={handleModelChange}
          onOpenSidebar={openDrawer}
          onCreate={handleCreateChat}
        />
      </main>
    </div>
  );
}
