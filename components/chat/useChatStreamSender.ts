"use client";

import { useCallback, useEffect, useRef } from "react";
import { useAppDispatch } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { streamChatMessage } from "@/lib/chatStream";
import { ChatMessage } from "@/lib/types";
import {
  beginStream,
  clearError,
  finishStreaming,
  streamComplete,
  streamDelta,
  streamError,
  streamToolEnd,
  streamToolStart,
  streamUserMessage,
} from "@/store/chatSlice";
import { useChatLiveRegion } from "./useChatLiveRegion";

interface UseChatStreamSenderOptions {
  chatId: string | null;
  appendOptimisticUserMessage?: boolean;
}

interface ChatStreamSender {
  liveMessage: string;
  handleSend: (content: string, fileIds: string[]) => Promise<void>;
  handleStop: () => void;
}

export function useChatStreamSender({
  chatId,
  appendOptimisticUserMessage = false,
}: UseChatStreamSenderOptions): ChatStreamSender {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const controllerRef = useRef<AbortController | null>(null);
  const {
    text: liveMessage,
    announce: announceLive,
    pushStreamingText,
    clearPending,
  } = useChatLiveRegion();

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const handleStop = useCallback((): void => {
    const controller = controllerRef.current;
    if (!controller) {
      return;
    }
    controllerRef.current = null;
    controller.abort();
    announceLive(t("chat.live.stopped"));
  }, [announceLive, t]);

  const handleSend = useCallback(
    async (content: string, fileIds: string[]): Promise<void> => {
      if (!chatId) {
        return;
      }
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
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
            onUserMessage: (message) => dispatch(streamUserMessage(message)),
            onDelta: (text) => {
              dispatch(streamDelta(text));
              accumulated += text;
              pushStreamingText(accumulated);
            },
            onToolStart: (toolCall) => dispatch(streamToolStart(toolCall)),
            onToolEnd: (toolCall) => dispatch(streamToolEnd(toolCall)),
            onComplete: (message) => {
              if (controllerRef.current === controller) {
                controllerRef.current = null;
              }
              dispatch(streamComplete(message));
              announceLive(t("chat.live.complete"));
            },
            onError: (message) => {
              clearPending();
              dispatch(streamError(message));
            },
          },
          controller.signal,
        );
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        clearPending();
        dispatch(finishStreaming());
      }
    },
    [
      appendOptimisticUserMessage,
      announceLive,
      chatId,
      clearPending,
      dispatch,
      pushStreamingText,
      t,
    ],
  );

  return { liveMessage, handleSend, handleStop };
}
