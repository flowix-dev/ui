"use client";

import { useEffect, useRef } from "react";

interface UseChatUrlOptions {
  currentChatId: string | null;
  chatIds: string[];
  enabled: boolean;
  scopeKey?: string;
  onSelect: (chatId: string) => void;
}

const CHAT_PARAM = "chat";

function readChatParam(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return new URLSearchParams(window.location.search).get(CHAT_PARAM);
}

function writeChatParam(chatId: string): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get(CHAT_PARAM) === chatId) {
    return;
  }
  url.searchParams.set(CHAT_PARAM, chatId);
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

export function useChatUrl({
  currentChatId,
  chatIds,
  enabled,
  scopeKey = "",
  onSelect,
}: UseChatUrlOptions): void {
  const restoredRef = useRef(false);
  const scopeRef = useRef(scopeKey);

  useEffect(() => {
    if (scopeRef.current === scopeKey) {
      return;
    }
    scopeRef.current = scopeKey;
    restoredRef.current = false;
  }, [scopeKey]);

  useEffect(() => {
    if (!enabled || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    const param = readChatParam();
    if (param && param !== currentChatId && chatIds.includes(param)) {
      onSelect(param);
    }
  }, [enabled, currentChatId, chatIds, onSelect]);

  const validChatId =
    currentChatId !== null && chatIds.includes(currentChatId)
      ? currentChatId
      : null;

  useEffect(() => {
    if (!validChatId) {
      return;
    }
    writeChatParam(validChatId);
  }, [validChatId]);
}
