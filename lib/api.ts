import axios, { type AxiosResponse } from "axios";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

const AUTH_NO_REFRESH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
];

const PUBLIC_PATHNAMES = new Set(["/", "/signin", "/register"]);

let refreshPromise: Promise<void> | null = null;

const refreshAccessToken = (): Promise<void> => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<unknown>(
        `${api.defaults.baseURL}/auth/refresh`,
        {},
        { withCredentials: true },
      )
      .then((): void => undefined)
      .finally((): void => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const redirectToLogin = (): void => {
  if (typeof window === "undefined") {
    return;
  }
  if (PUBLIC_PATHNAMES.has(window.location.pathname)) {
    return;
  }
  window.location.href = "/signin";
};

api.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => response,
  async (error: unknown): Promise<AxiosResponse> => {
    if (!axios.isAxiosError<unknown, unknown>(error)) {
      return Promise.reject(error);
    }
    const originalRequest = error.config;
    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }
    const isAuthEndpoint = AUTH_NO_REFRESH_ENDPOINTS.some((endpoint) =>
      originalRequest.url?.endsWith(endpoint),
    );
    if (originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }
    originalRequest._retry = true;
    try {
      await refreshAccessToken();
    } catch {
      redirectToLogin();
      return Promise.reject(error);
    }
    return api(originalRequest);
  },
);

export default api;

export const authApi = {
  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  refresh: () => api.post("/auth/refresh"),
};

export const workflowApi = {
  run: (workflowId: string, file?: File) => {
    if (!file) {
      return api.post(`/workflows/${workflowId}/run`);
    }
    const form = new FormData();
    form.append("file", file);
    return api.post(`/workflows/${workflowId}/run`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getExecution: (executionId: string) => api.get(`/executions/${executionId}`),
  cancelExecution: (executionId: string) =>
    api.post(`/workflows/executions/${executionId}/cancel`),
  getWorkflowExecutions: (workflowId: string, page = 1, limit = 20) =>
    api.get(`/workflows/${workflowId}/executions?page=${page}&limit=${limit}`),
  getUserExecutions: (page = 1, limit = 20) =>
    api.get(`/executions?page=${page}&limit=${limit}`),
};

export const workflowCrudApi = {
  list: () => api.get("/workflows"),
  get: (id: string) => api.get(`/workflows/${id}`),
  create: (name: string, parentWorkflowId?: string) =>
    api.post("/workflows", { name, parentWorkflowId }),
  update: (
    id: string,
    data: { name?: string; nodes?: unknown[]; edges?: unknown[] },
  ) => api.patch(`/workflows/${id}`, data),
  delete: (id: string) => api.delete(`/workflows/${id}`),
};

export const nodeDefinitionsApi = {
  list: () => api.get("/node-definitions"),
  listPublicTools: () => api.get("/node-definitions/public-tools"),
};

export const modelApi = {
  list: () => api.get("/models"),
};

export const usersApi = {
  savePuterToken: (token: string) =>
    api.put("/users/me/puter-token", { token }),
  getPuterUsage: () => api.get("/users/me/puter-usage"),
};

export const chatApi = {
  list: () => api.get("/chats"),
  create: (data: {
    title?: string;
    model?: string;
    assistantId?: string;
    chatbotId?: string;
  }) => api.post("/chats", data),
  get: (chatId: string) => api.get(`/chats/${chatId}`),
  update: (chatId: string, data: { title?: string; model?: string }) =>
    api.patch(`/chats/${chatId}`, data),
  delete: (chatId: string) => api.delete(`/chats/${chatId}`),
  getMessages: (chatId: string) => api.get(`/chats/${chatId}/messages`),
  listFiles: (chatId: string) => api.get(`/chats/${chatId}/files`),
  uploadFile: (chatId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/chats/${chatId}/files`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const assistantsApi = {
  list: () => api.get("/assistants"),
  get: (assistantId: string) => api.get(`/assistants/${assistantId}`),
  create: (data: { name: string; systemPrompt: string; model?: string }) =>
    api.post("/assistants", data),
  update: (
    assistantId: string,
    data: { name?: string; systemPrompt?: string; model?: string },
  ) => api.patch(`/assistants/${assistantId}`, data),
  delete: (assistantId: string) => api.delete(`/assistants/${assistantId}`),
  uploadFile: (assistantId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/assistants/${assistantId}/files`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  deleteFile: (assistantId: string, fileName: string) =>
    api.delete(
      `/assistants/${assistantId}/files/${encodeURIComponent(fileName)}`,
    ),
};

export const chatbotsApi = {
  list: () => api.get("/chatbots"),
  get: (chatbotId: string) => api.get(`/chatbots/${chatbotId}`),
  create: (data: {
    name: string;
    systemPrompt: string;
    model?: string;
    allowFileUpload?: boolean;
    tools?: Array<{ fnKey: string; name: string }>;
    allowedDomains?: string[];
    welcomeMessage?: string;
    placeholder?: string;
    primaryColor?: string;
    position?: "bottom-left" | "bottom-right";
    autoOpen?: boolean;
    showPoweredBy?: boolean;
    temperature?: number;
  }) => api.post("/chatbots", data),
  update: (
    chatbotId: string,
    data: Partial<{
      name: string;
      systemPrompt: string;
      model: string;
      allowFileUpload: boolean;
      tools: Array<{ fnKey: string; name: string }>;
      allowedDomains: string[];
      welcomeMessage: string;
      placeholder: string;
      primaryColor: string;
      position: "bottom-left" | "bottom-right";
      autoOpen: boolean;
      showPoweredBy: boolean;
      temperature: number;
      avatarUrl: string;
    }>,
  ) => api.patch(`/chatbots/${chatbotId}`, data),
  delete: (chatbotId: string) => api.delete(`/chatbots/${chatbotId}`),
  regenerateToken: (chatbotId: string) =>
    api.post<{ publicToken: string }>(
      `/chatbots/${chatbotId}/regenerate-token`,
    ),
  uploadFile: (chatbotId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/chatbots/${chatbotId}/files`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  deleteFile: (chatbotId: string, fileName: string) =>
    api.delete(`/chatbots/${chatbotId}/files/${encodeURIComponent(fileName)}`),
};
