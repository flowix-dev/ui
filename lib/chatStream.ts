import axios from "axios";
import { ChatMessage, ToolCall } from "@/lib/types";
import { translate } from "@/lib/i18n/translate";

const API_BASE_URL = "/api";

export interface StreamHandlers {
  onUserMessage?: (message: ChatMessage) => void;
  onDelta?: (text: string) => void;
  onToolStart?: (toolCall: ToolCall) => void;
  onToolEnd?: (toolCall: ToolCall) => void;
  onComplete?: (message: ChatMessage) => void;
  onError?: (message: string) => void;
}

interface StreamEvent {
  event: string;
  data: unknown;
}

function parseSseBuffer(buffer: string): {
  events: StreamEvent[];
  rest: string;
} {
  const events: StreamEvent[] = [];
  let rest = buffer;
  let index: number;

  while ((index = rest.indexOf("\n\n")) !== -1) {
    const raw = rest.slice(0, index);
    rest = rest.slice(index + 2);
    let eventName = "message";
    let data = "";
    for (const line of raw.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        data += line.slice(5).trim();
      }
    }
    if (!data) {
      continue;
    }
    try {
      events.push({ event: eventName, data: JSON.parse(data) });
    } catch {
      continue;
    }
  }

  return { events, rest };
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) {
    return true;
  }
  return error instanceof Error && error.name === "AbortError";
}

async function fetchStream(
  chatId: string,
  content: string,
  fileIds: string[],
  signal?: AbortSignal,
): Promise<Response> {
  const init: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ content, fileIds }),
  };
  if (signal) {
    init.signal = signal;
  }
  const response = await fetch(
    `${API_BASE_URL}/chats/${chatId}/messages`,
    init,
  );

  if (response.status === 401) {
    try {
      await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        {},
        { withCredentials: true },
      );
      if (signal?.aborted) {
        return response;
      }
      return fetch(`${API_BASE_URL}/chats/${chatId}/messages`, init);
    } catch {
      if (signal?.aborted) {
        return response;
      }
      if (typeof window !== "undefined") {
        window.location.href = "/signin";
      }
    }
  }

  return response;
}

export async function streamChatMessage(
  chatId: string,
  content: string,
  fileIds: string[],
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetchStream(chatId, content, fileIds, signal);
  } catch (error) {
    if (isAbortError(error, signal)) {
      return;
    }
    handlers.onError?.(
      error instanceof Error
        ? error.message
        : translate("chat.errors.connectionLost"),
    );
    return;
  }

  if (signal?.aborted) {
    return;
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;
    if (signal?.aborted) {
      return;
    }
    handlers.onError?.(body?.message ?? translate("chat.errors.sendFailed"));
    return;
  }

  if (signal?.aborted) {
    return;
  }

  if (!response.body) {
    handlers.onError?.(translate("chat.errors.emptyResponse"));
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (signal?.aborted) {
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      const { events, rest } = parseSseBuffer(buffer);
      buffer = rest;
      for (const entry of events) {
        if (signal?.aborted) {
          return;
        }
        switch (entry.event) {
          case "message.started":
            handlers.onUserMessage?.(
              (entry.data as { message: ChatMessage }).message,
            );
            break;
          case "content.delta":
            handlers.onDelta?.((entry.data as { text: string }).text);
            break;
          case "tool.started":
            handlers.onToolStart?.(
              (entry.data as { toolCall: ToolCall }).toolCall,
            );
            break;
          case "tool.finished":
            handlers.onToolEnd?.(
              (entry.data as { toolCall: ToolCall }).toolCall,
            );
            break;
          case "message.completed":
            handlers.onComplete?.(
              (entry.data as { message: ChatMessage }).message,
            );
            break;
          case "error":
            handlers.onError?.((entry.data as { message: string }).message);
            break;
          default:
            break;
        }
      }
    }

    if (signal?.aborted) {
      return;
    }

    const { events } = parseSseBuffer(buffer);
    for (const entry of events) {
      if (entry.event === "message.completed") {
        handlers.onComplete?.((entry.data as { message: ChatMessage }).message);
      } else if (entry.event === "error") {
        handlers.onError?.((entry.data as { message: string }).message);
      }
    }
  } catch (error) {
    if (isAbortError(error, signal)) {
      return;
    }
    handlers.onError?.(
      error instanceof Error
        ? error.message
        : translate("chat.errors.connectionLost"),
    );
  } finally {
    reader.releaseLock();
  }
}
