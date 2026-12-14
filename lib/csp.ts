const DEFAULT_API_URL = "http://localhost:8000/api";
const PUTER_ORIGIN = "https://js.puter.com";

interface ApiOrigins {
  origin: string;
  websocketOrigin: string;
}

function getApiOrigins(): ApiOrigins {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
  try {
    const url = new URL(apiUrl);
    const protocol = url.protocol === "https:" ? "wss:" : "ws:";
    return {
      origin: url.origin,
      websocketOrigin: `${protocol}//${url.host}`,
    };
  } catch {
    return { origin: "", websocketOrigin: "" };
  }
}

export function generateCspNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

export function buildCsp(nonce: string): string {
  const { origin, websocketOrigin } = getApiOrigins();
  const scriptSources = ["'self'", `'nonce-${nonce}'`, PUTER_ORIGIN];
  if (process.env.NODE_ENV === "development") {
    scriptSources.push("'unsafe-eval'");
  }
  const connectSources = ["'self'", PUTER_ORIGIN];
  if (origin) {
    connectSources.push(origin, websocketOrigin);
  }
  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
