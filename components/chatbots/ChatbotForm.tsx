"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chatbot, ChatModel } from "@/lib/types";
import { chatbotsApi, nodeDefinitionsApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import FieldError from "@/components/forms/FieldError";
import RequiredFieldLabel from "@/components/forms/RequiredFieldLabel";

interface PublicTool {
  _id: string;
  fnKey: string;
  name: string;
  title?: { en?: string; es?: string };
  category: string;
}

type ToolsStatus = "idle" | "loading" | "loaded" | "error";

interface ToolRow {
  fnKey: string;
  label: string;
}

interface ChatbotFormProps {
  initial?: Chatbot | null;
  models: ChatModel[];
  onSave: (chatbot: Chatbot) => void;
  onCancel: () => void;
}

type RequiredField = "name" | "systemPrompt";

interface RequiredErrors {
  name: boolean;
  systemPrompt: boolean;
}

interface FocusRequest {
  field: RequiredField;
}

function requestPublicTools(
  requestIdRef: { current: number },
  mountedRef: { current: boolean },
  onLoaded: (tools: PublicTool[]) => void,
  onError: () => void,
): void {
  requestIdRef.current += 1;
  const requestId = requestIdRef.current;
  nodeDefinitionsApi
    .listPublicTools()
    .then(({ data }) => {
      if (!mountedRef.current || requestIdRef.current !== requestId) {
        return;
      }
      onLoaded(data.tools);
    })
    .catch(() => {
      if (!mountedRef.current || requestIdRef.current !== requestId) {
        return;
      }
      onError();
    });
}

const inputClassName =
  "w-full rounded-md border border-hairline-strong bg-canvas-soft px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export default function ChatbotForm({
  initial,
  models,
  onSave,
  onCancel,
}: ChatbotFormProps) {
  const { t, localized } = useI18n();
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? "");
  const [model, setModel] = useState(initial?.model ?? models[0]?.id ?? "");
  const [welcomeMessage, setWelcomeMessage] = useState(
    initial?.welcomeMessage ?? "",
  );
  const [placeholder, setPlaceholder] = useState(initial?.placeholder ?? "");
  const [allowFileUpload, setAllowFileUpload] = useState(
    initial?.allowFileUpload ?? false,
  );
  const [primaryColor, setPrimaryColor] = useState(
    initial?.primaryColor ?? "#010a35",
  );
  const [position, setPosition] = useState<"bottom-left" | "bottom-right">(
    initial?.position ?? "bottom-right",
  );
  const [autoOpen, setAutoOpen] = useState(initial?.autoOpen ?? false);
  const [showPoweredBy, setShowPoweredBy] = useState(
    initial?.showPoweredBy ?? true,
  );
  const [domainsText, setDomainsText] = useState(
    (initial?.allowedDomains ?? []).join("\n"),
  );
  const savedTools = useMemo(() => initial?.tools ?? [], [initial]);
  const savedToolNames = useMemo(
    () => new Map(savedTools.map((tool) => [tool.fnKey, tool.name])),
    [savedTools],
  );
  const [availableTools, setAvailableTools] = useState<PublicTool[]>([]);
  const [selectedTools, setSelectedTools] = useState<Set<string>>(
    () => new Set(savedTools.map((t) => t.fnKey)),
  );
  const [toolsStatus, setToolsStatus] = useState<ToolsStatus>(
    initial ? "loading" : "idle",
  );
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<
    Array<{ name: string; type: string; size: number }>
  >(initial?.files ?? []);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<RequiredErrors>({
    name: false,
    systemPrompt: false,
  });
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const isEdit = Boolean(initial);

  useEffect(() => {
    if (!focusRequest) {
      return;
    }
    if (focusRequest.field === "name") {
      nameRef.current?.focus();
    } else {
      promptRef.current?.focus();
    }
  }, [focusRequest]);

  const handleNameChange = (value: string): void => {
    setName(value);
    if (value.trim()) {
      setErrors((prev) => (prev.name ? { ...prev, name: false } : prev));
    }
  };

  const handlePromptChange = (value: string): void => {
    setSystemPrompt(value);
    if (value.trim()) {
      setErrors((prev) =>
        prev.systemPrompt ? { ...prev, systemPrompt: false } : prev,
      );
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const handleToolsLoaded = useCallback((tools: PublicTool[]): void => {
    setAvailableTools(tools);
    setToolsStatus("loaded");
  }, []);

  const handleToolsError = useCallback((): void => {
    setToolsStatus("error");
  }, []);

  const loadTools = useCallback((): void => {
    setToolsStatus("loading");
    requestPublicTools(
      requestIdRef,
      mountedRef,
      handleToolsLoaded,
      handleToolsError,
    );
  }, [handleToolsLoaded, handleToolsError]);

  useEffect(() => {
    if (!isEdit) {
      return;
    }
    requestPublicTools(
      requestIdRef,
      mountedRef,
      handleToolsLoaded,
      handleToolsError,
    );
  }, [isEdit, handleToolsLoaded, handleToolsError]);

  const loadedToolKeys = useMemo(
    () => new Set(availableTools.map((tool) => tool.fnKey)),
    [availableTools],
  );

  const toolRows: ToolRow[] = useMemo(() => {
    if (toolsStatus !== "loaded") {
      return [];
    }
    return [
      ...availableTools.map((tool) => ({
        fnKey: tool.fnKey,
        label: localized(tool.title) || tool.name,
      })),
      ...savedTools
        .filter((tool) => !loadedToolKeys.has(tool.fnKey))
        .map((tool) => ({ fnKey: tool.fnKey, label: tool.name })),
    ];
  }, [toolsStatus, availableTools, savedTools, loadedToolKeys, localized]);

  const resolveTools = (): Array<{ fnKey: string; name: string }> => {
    const loadedByFnKey = new Map(
      availableTools.map((tool) => [tool.fnKey, tool]),
    );
    return Array.from(selectedTools).map((fnKey) => {
      const tool = loadedByFnKey.get(fnKey);
      if (tool) {
        return { fnKey, name: localized(tool.title) || tool.name };
      }
      return { fnKey, name: savedToolNames.get(fnKey) ?? fnKey };
    });
  };

  const selectionMatchesSaved = (): boolean => {
    if (selectedTools.size !== savedToolNames.size) {
      return false;
    }
    return Array.from(savedToolNames.keys()).every((fnKey) =>
      selectedTools.has(fnKey),
    );
  };

  const toggleTool = (fnKey: string) => {
    setSelectedTools((prev) => {
      const next = new Set(prev);
      if (next.has(fnKey)) {
        next.delete(fnKey);
      } else {
        next.add(fnKey);
      }
      return next;
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !initial) return;
    setUploading(true);
    try {
      const { data } = await chatbotsApi.uploadFile(initial._id, file);
      setFiles(data.chatbot.files);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("chatbots.form.uploadError"),
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFileDelete = async (fileName: string) => {
    if (!initial) return;
    try {
      const { data } = await chatbotsApi.deleteFile(initial._id, fileName);
      setFiles(data.chatbot.files);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("chatbots.form.deleteError"),
      );
    }
  };

  const handleSave = async () => {
    const invalidName = !name.trim();
    const invalidPrompt = !systemPrompt.trim();
    if (invalidName || invalidPrompt) {
      setErrors({ name: invalidName, systemPrompt: invalidPrompt });
      setFocusRequest({ field: invalidName ? "name" : "systemPrompt" });
      return;
    }
    setErrors({ name: false, systemPrompt: false });
    setBusy(true);
    try {
      const basePayload = {
        name,
        systemPrompt,
        model,
        welcomeMessage: welcomeMessage || undefined,
        placeholder: placeholder || undefined,
        allowFileUpload,
        primaryColor,
        position,
        autoOpen,
        showPoweredBy,
        allowedDomains: domainsText
          .split("\n")
          .map((d) => d.trim())
          .filter(Boolean),
      };
      const payload =
        initial && toolsStatus === "loaded" && !selectionMatchesSaved()
          ? { ...basePayload, tools: resolveTools() }
          : basePayload;

      if (initial) {
        const { data } = await chatbotsApi.update(initial._id, payload);
        onSave(data.chatbot);
      } else {
        const { data } = await chatbotsApi.create({
          ...basePayload,
          tools: resolveTools(),
        });
        onSave(data.chatbot);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("chatbots.form.saveError"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft">
      <h2 className="mb-4 text-display text-base text-ink">
        {initial
          ? t("chatbots.form.editTitle", { name: initial.name })
          : t("chatbots.form.createTitle")}
      </h2>
      <div className="space-y-4">
        <div>
          <RequiredFieldLabel
            htmlFor="chatbot-name"
            label={t("chatbots.form.name")}
          />
          <input
            ref={nameRef}
            id="chatbot-name"
            type="text"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={t("chatbots.form.namePlaceholder")}
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "chatbot-name-error" : undefined}
            className={inputClassName}
          />
          <FieldError
            id="chatbot-name-error"
            message={errors.name ? t("common.validation.required") : undefined}
          />
        </div>

        <div>
          <RequiredFieldLabel
            htmlFor="chatbot-prompt"
            label={t("chatbots.form.systemPrompt")}
          />
          <textarea
            ref={promptRef}
            id="chatbot-prompt"
            value={systemPrompt}
            onChange={(e) => handlePromptChange(e.target.value)}
            placeholder={t("chatbots.form.systemPromptPlaceholder")}
            rows={4}
            aria-required="true"
            aria-invalid={errors.systemPrompt ? true : undefined}
            aria-describedby={
              errors.systemPrompt ? "chatbot-prompt-error" : undefined
            }
            className={`${inputClassName} resize-y`}
          />
          <FieldError
            id="chatbot-prompt-error"
            message={
              errors.systemPrompt ? t("common.validation.required") : undefined
            }
          />
        </div>

        <div>
          <label
            htmlFor="chatbot-model"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("chatbots.form.model")}
          </label>
          <select
            id="chatbot-model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className={inputClassName}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="chatbot-welcome-message"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("chatbots.form.welcomeMessage")}
          </label>
          <input
            id="chatbot-welcome-message"
            type="text"
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            placeholder={t("chatbots.form.welcomeMessagePlaceholder")}
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="chatbot-input-placeholder"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("chatbots.form.inputPlaceholder")}
          </label>
          <input
            id="chatbot-input-placeholder"
            type="text"
            value={placeholder}
            onChange={(e) => setPlaceholder(e.target.value)}
            placeholder={t("chatbots.form.defaultPlaceholder")}
            className={inputClassName}
          />
        </div>

        <div>
          <p className="mb-1 block text-sm font-medium text-ink">
            {t("chatbots.form.toolsSection")}
          </p>
          {toolsStatus === "loaded" ? (
            toolRows.length > 0 ? (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {toolRows.map((row) => (
                  <label
                    key={row.fnKey}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-hairline bg-canvas-soft px-3 py-1.5 text-sm text-body transition hover:border-primary/50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTools.has(row.fnKey)}
                      onChange={() => toggleTool(row.fnKey)}
                      className="accent-primary"
                    />
                    <span className="truncate">{row.label}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">
                {t("chatbots.form.toolsEmpty")}
              </p>
            )
          ) : toolsStatus === "loading" ? (
            <p className="text-xs text-muted">
              {t("chatbots.form.toolsLoading")}
            </p>
          ) : toolsStatus === "error" ? (
            <div className="flex items-center gap-2">
              <p className="text-xs text-semantic-error">
                {t("chatbots.form.toolsLoadError")}
              </p>
              <button
                type="button"
                onClick={() => void loadTools()}
                className="btn-secondary"
              >
                {t("chatbots.form.toolsRetry")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void loadTools()}
              className="btn-secondary"
            >
              {t("chatbots.form.toolsLoad")}
            </button>
          )}
          <p className="mt-2 text-xs text-muted">
            {t("chatbots.form.toolsHint")}
          </p>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-md border border-hairline bg-canvas-soft px-3 py-2.5">
          <span className="text-sm text-body">
            {t("chatbots.form.allowFileUpload")}
          </span>
          <input
            type="checkbox"
            checked={allowFileUpload}
            onChange={(e) => setAllowFileUpload(e.target.checked)}
            className="accent-primary"
          />
        </label>

        {initial && (
          <div>
            <p className="mb-1 block text-sm font-medium text-ink">
              {t("chatbots.form.filesTitle")}
            </p>
            <p className="mb-2 text-xs text-muted">
              {t("chatbots.form.filesHint")}
            </p>
            {files.length > 0 && (
              <div className="mb-2 space-y-1">
                {files.map((f) => (
                  <div
                    key={f.name}
                    className="flex items-center justify-between rounded-md border border-hairline bg-canvas-soft px-3 py-1.5 text-sm"
                  >
                    <span className="truncate text-body">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => handleFileDelete(f.name)}
                      className="ml-2 shrink-0 text-semantic-error hover:underline cursor-pointer"
                    >
                      {t("common.actions.delete")}
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-secondary text-sm"
            >
              {uploading
                ? t("common.actions.uploading")
                : t("chatbots.form.uploadFile")}
            </button>
          </div>
        )}

        <div>
          <label
            htmlFor="chatbot-domains"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("chatbots.form.domainsTitle")}
          </label>
          <textarea
            id="chatbot-domains"
            value={domainsText}
            onChange={(e) => setDomainsText(e.target.value)}
            placeholder={t("chatbots.form.domainsPlaceholder")}
            rows={2}
            className={`${inputClassName} resize-y font-mono text-xs`}
          />
          <p className="mt-1 text-xs text-muted">
            {t("chatbots.form.domainsHint")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="chatbot-primary-color"
              className="mb-1 block text-sm font-medium text-ink"
            >
              {t("chatbots.form.primaryColor")}
            </label>
            <input
              id="chatbot-primary-color"
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-md border border-hairline-strong bg-canvas-soft"
            />
          </div>
          <div>
            <label
              htmlFor="chatbot-position"
              className="mb-1 block text-sm font-medium text-ink"
            >
              {t("chatbots.form.position")}
            </label>
            <select
              id="chatbot-position"
              value={position}
              onChange={(e) =>
                setPosition(e.target.value as "bottom-left" | "bottom-right")
              }
              className={inputClassName}
            >
              <option value="bottom-right">
                {t("chatbots.form.positionRight")}
              </option>
              <option value="bottom-left">
                {t("chatbots.form.positionLeft")}
              </option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
            <input
              type="checkbox"
              checked={autoOpen}
              onChange={(e) => setAutoOpen(e.target.checked)}
              className="accent-primary"
            />
            {t("chatbots.form.autoOpen")}
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
            <input
              type="checkbox"
              checked={showPoweredBy}
              onChange={(e) => setShowPoweredBy(e.target.checked)}
              className="accent-primary"
            />
            {t("chatbots.form.poweredBy")}
          </label>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button onClick={handleSave} disabled={busy} className="btn-primary">
          {busy
            ? t("common.actions.saving")
            : initial
              ? t("chatbots.form.saveChanges")
              : t("chatbots.form.create")}
        </button>
        <button onClick={onCancel} className="btn-secondary">
          {t("common.actions.cancel")}
        </button>
      </div>
    </div>
  );
}
