import { io, Socket } from "socket.io-client";

const DEV_SOCKET_URL = "http://localhost:8000";

let socket: Socket | null = null;

function resolveSocketUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(
    /\/+$/,
    "",
  );
  if (configured) {
    return configured.endsWith("/api") ? configured.slice(0, -4) : configured;
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  if (process.env.NODE_ENV !== "production") {
    return DEV_SOCKET_URL;
  }
  return "";
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io(resolveSocketUrl(), {
      autoConnect: false,
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
  }
  return socket;
}

export function connectSocket(): Socket {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
}

export function subscribeExecution(executionId: string): void {
  const s = getSocket();
  s.emit("subscribe:execution", executionId);
}

export function unsubscribeExecution(executionId: string): void {
  const s = getSocket();
  s.emit("unsubscribe:execution", executionId);
}
