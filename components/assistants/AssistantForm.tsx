"use client";

import { useEffect, useRef, useState } from "react";
import { Assistant, AssistantFile, ChatModel } from "@/lib/types";
import { assistantsApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import FieldError from "@/components/forms/FieldError";
import RequiredFieldLabel from "@/components/forms/RequiredFieldLabel";

interface AssistantFormProps {
  initial?: Assistant | null;
  models: ChatModel[];
  onSave: (assistant: Assistant) => void;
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

const inputClassName =
  "w-full rounded-md border border-hairline-strong bg-canvas-soft px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export default function AssistantForm({
  initial,
  models,
  onSave,
  onCancel,
}: AssistantFormProps) {
  const { t } = useI18n();
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? "");
  const [model, setModel] = useState(initial?.model ?? models[0]?.id ?? "");
  const [files, setFiles] = useState<AssistantFile[]>(initial?.files ?? []);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<RequiredErrors>({
    name: false,
    systemPrompt: false,
  });
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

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
      if (initial) {
        const { data } = await assistantsApi.update(initial._id, {
          name,
          systemPrompt,
          model,
        });
        onSave(data.assistant);
      } else {
        const { data } = await assistantsApi.create({
          name,
          systemPrompt,
          model,
        });
        onSave(data.assistant);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("assistants.form.saveError"),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (selected: FileList | null) => {
    if (!selected?.[0] || !initial) {
      return;
    }
    setUploading(true);
    try {
      const { data } = await assistantsApi.uploadFile(initial._id, selected[0]);
      setFiles(data.assistant.files);
    } catch {
      toast.error(t("assistants.form.uploadError"));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = async (fileName: string) => {
    if (!initial) {
      return;
    }
    try {
      const { data } = await assistantsApi.deleteFile(initial._id, fileName);
      setFiles(data.assistant.files);
    } catch {
      toast.error(t("assistants.form.deleteError"));
    }
  };

  return (
    <div className="rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft">
      <h2 className="mb-4 text-display text-base text-ink">
        {initial
          ? t("assistants.form.editTitle", { name: initial.name })
          : t("assistants.form.createTitle")}
      </h2>
      <div className="space-y-4">
        <div>
          <RequiredFieldLabel
            htmlFor="assistant-name"
            label={t("assistants.form.name")}
          />
          <input
            ref={nameRef}
            id="assistant-name"
            type="text"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={t("assistants.form.namePlaceholder")}
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "assistant-name-error" : undefined}
            className={inputClassName}
          />
          <FieldError
            id="assistant-name-error"
            message={errors.name ? t("common.validation.required") : undefined}
          />
        </div>

        <div>
          <RequiredFieldLabel
            htmlFor="assistant-prompt"
            label={t("assistants.form.prompt")}
          />
          <textarea
            ref={promptRef}
            id="assistant-prompt"
            value={systemPrompt}
            onChange={(e) => handlePromptChange(e.target.value)}
            placeholder={t("assistants.form.promptPlaceholder")}
            rows={4}
            aria-required="true"
            aria-invalid={errors.systemPrompt ? true : undefined}
            aria-describedby={
              errors.systemPrompt ? "assistant-prompt-error" : undefined
            }
            className={`${inputClassName} resize-y`}
          />
          <FieldError
            id="assistant-prompt-error"
            message={
              errors.systemPrompt ? t("common.validation.required") : undefined
            }
          />
        </div>

        <div>
          <label
            htmlFor="assistant-model"
            className="mb-1 block text-sm font-medium text-ink"
          >
            {t("assistants.form.model")}
          </label>
          <select
            id="assistant-model"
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
          <p className="mb-1 block text-sm font-medium text-ink">
            {t("assistants.form.filesLabel")}
          </p>
          {initial ? (
            <div className="space-y-2">
              {files.length > 0 && (
                <ul className="space-y-1">
                  {files.map((file) => (
                    <li
                      key={file.name}
                      className="flex items-center justify-between rounded-md border border-hairline bg-canvas-soft px-3 py-1.5 text-sm text-body"
                    >
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.name)}
                        className="ml-2 shrink-0 text-xs text-semantic-error hover:underline cursor-pointer"
                      >
                        {t("common.actions.remove")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-hairline-strong bg-canvas-soft px-3 py-2.5 text-sm text-body transition hover:border-primary/50 hover:bg-surface-strong">
                {uploading
                  ? t("common.actions.uploading")
                  : t("assistants.form.uploadFile")}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files)}
                />
              </label>
              <p className="text-xs text-muted">
                {t("assistants.form.filesHint")}
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted">
              {t("assistants.form.saveFirst")}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button onClick={handleSave} disabled={busy} className="btn-primary">
          {busy
            ? t("common.actions.saving")
            : initial
              ? t("assistants.form.saveChanges")
              : t("assistants.form.create")}
        </button>
        <button onClick={onCancel} className="btn-secondary">
          {t("common.actions.cancel")}
        </button>
      </div>
    </div>
  );
}
