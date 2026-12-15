"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useAppDispatch } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { streamChatMessage } from "@/lib/chatStream";
import { ChatMessage } from "@/lib/types";
import {
  beginStream,
  clearError,
  discardStreaming,
  finishStreaming,
  streamComplete,
  streamDelta,
  streamError,
  streamToolEnd,
  streamToolStart,
  streamUserMessage,
} from "@/store/chatSlice";
import { useChatLiveRegion } from "./useChatLiveRegion";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface UseChatStreamSenderOptions {
  chatId: string | null;
  appendOptimisticUserMessage?: boolean;
}

interface ChatStreamSender {
  liveMessage: string;
  handleSend: (content: string, fileIds: string[]) => Promise<void>;
  handleStop: () => void;
}

interface ActiveSend {
  controller: AbortController;
  chatId: string;
  stopped: boolean;
  finished: boolean;
}

export function useChatStreamSender({
  chatId,
  appendOptimisticUserMessage = false,
}: UseChatStreamSenderOptions): ChatStreamSender {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const activeSendRef = useRef<ActiveSend | null>(null);
  const chatIdRef = useRef<string | null>(chatId);
  const {
    text: liveMessage,
    announce: announceLive,
    pushStreamingText,
    clearPending,
    reset: resetLive,
  } = useChatLiveRegion();

  useIsomorphicLayoutEffect(() => {
    chatIdRef.current = chatId;
    return () => {
      const send = activeSendRef.current;
      activeSendRef.current = null;
      if (send) {
        send.controller.abort();
        dispatch(discardStreaming());
      }
      resetLive();
    };
  }, [chatId, dispatch, resetLive]);

  const handleStop = useCallback((): void => {
    const send = activeSendRef.current;
    if (!send || send.finished) {
      return;
    }
    send.stopped = true;
    activeSendRef.current = null;
    send.controller.abort();
    announceLive(t("chat.live.stopped"));
  }, [announceLive, t]);

  const handleSend = useCallback(
    async (content: string, fileIds: string[]): Promise<void> => {
      if (!chatId) {
        return;
      }
      const previous = activeSendRef.current;
      if (previous) {
        activeSendRef.current = null;
        previous.controller.abort();
      }
      const send: ActiveSend = {
        controller: new AbortController(),
        chatId,
        stopped: false,
        finished: false,
      };
      activeSendRef.current = send;
      const isCurrentSend = (): boolean =>
        activeSendRef.current === send && chatIdRef.current === send.chatId;
      dispatch(clearError());
      if (appendOptimisticUserMessage) {
        const now = new Date().toISOString();
        const tempUserMessage: ChatMessage = {
          _id: `temp-${Date.now()}`,
          chatId,
          authorId: "",
          role: "user",
          content,
          attachments: [],
          toolCalls: [],
          createdAt: now,
          updatedAt: now,
        };
        dispatch(streamUserMessage(tempUserMessage));
      }
      dispatch(beginStream());
      announceLive(t("chat.live.responding"));
      let accumulated = "";
      try {
        await streamChatMessage(
          chatId,
          content,
          fileIds,
          {
            onUserMessage: (message) => {
              if (!isCurrentSend()) {
                return;
              }
              dispatch(streamUserMessage(message));
            },
            onDelta: (text) => {
              if (!isCurrentSend()) {
                return;
              }
              dispatch(streamDelta(text));
              accumulated += text;
              pushStreamingText(accumulated);
            },
            onToolStart: (toolCall) => {
              if (!isCurrentSend()) {
                return;
              }
              dispatch(streamToolStart(toolCall));
            },
            onToolEnd: (toolCall) => {
              if (!isCurrentSend()) {
                return;
              }
              dispatch(streamToolEnd(toolCall));
            },
            onComplete: (message) => {
              if (!isCurrentSend()) {
                return;
              }
              send.finished = true;
              dispatch(streamComplete(message));
              announceLive(t("chat.live.complete"));
            },
            onError: (message) => {
              if (!isCurrentSend()) {
                return;
              }
              send.finished = true;
              resetLive();
              dispatch(streamError(message));
            },
          },
          send.controller.signal,
        );
      } finally {
        const wasActive = activeSendRef.current === send;
        if (wasActive) {
          activeSendRef.current = null;
        }
        const isCurrentChat = chatIdRef.current === send.chatId;
        const shouldFinish =
          isCurrentChat &&
          (wasActive || (send.stopped && activeSendRef.current === null));
        if (shouldFinish) {
          clearPending();
          dispatch(finishStreaming());
        } else if (!isCurrentChat && activeSendRef.current === null) {
          dispatch(discardStreaming());
        }
      }
    },
    [
      appendOptimisticUserMessage,
      announceLive,
      chatId,
      clearPending,
      dispatch,
      pushStreamingText,
      resetLive,
      t,
    ],
  );

  return { liveMessage, handleSend, handleStop };
}
