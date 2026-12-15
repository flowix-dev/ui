"use client";

import { useRef, useState } from "react";
import { chatApi } from "@/lib/api";
import { getApiServerMessage } from "@/lib/apiError";
import { ChatFile } from "@/lib/types";
import { useI18n } from "@/lib/i18n/LanguageProvider";

const ALLOWED_EXTENSIONS = new Set([
  ".txt",
  ".md",
  ".markdown",
  ".log",
  ".json",
  ".xml",
  ".html",
  ".css",
  ".js",
  ".ts",
  ".py",
  ".rb",
  ".go",
  ".java",
  ".yaml",
  ".yml",
  ".sh",
  ".sql",
  ".ini",
  ".tsv",
  ".csv",
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp",
  ".tiff",
  ".tif",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_FILE_SIZE_MB = 10;

function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot).toLowerCase() : "";
}

interface FilePickerProps {
  chatId: string;
  files: ChatFile[];
  disabled: boolean;
  onChange: (files: ChatFile[]) => void;
}

export default function FilePicker({
  chatId,
  files,
  disabled,
  onChange,
}: FilePickerProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (selected: FileList | null) => {
    if (!selected || selected.length === 0) {
      return;
    }
    setError(null);
    const errors: string[] = [];
    const validFiles: File[] = [];
    for (const file of Array.from(selected)) {
      if (!ALLOWED_EXTENSIONS.has(fileExtension(file.name))) {
        errors.push(t("chat.files.invalidType", { name: file.name }));
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(
          t("chat.files.tooLarge", { name: file.name, max: MAX_FILE_SIZE_MB }),
        );
        continue;
      }
      validFiles.push(file);
    }
    const uploaded: ChatFile[] = [];
    setUploading(true);
    try {
      for (const file of validFiles) {
        try {
          const response = await chatApi.uploadFile(chatId, file);
          uploaded.push(response.data.file as ChatFile);
        } catch (uploadError: unknown) {
          const reason =
            getApiServerMessage(uploadError) ?? t("chat.files.uploadError");
          errors.push(
            t("chat.files.uploadFailed", { name: file.name, reason }),
          );
        }
      }
    } finally {
      if (uploaded.length > 0) {
        onChange([...files, ...uploaded]);
      }
      setError(errors.length > 0 ? errors.join(" ") : null);
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const removeFile = (fileId: string) => {
    onChange(files.filter((file) => file._id !== fileId));
  };

  return (
    <>
      <div className="order-1 flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || disabled}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-body hover:bg-surface-strong hover:text-ink disabled:opacity-50 cursor-pointer"
          title={t("chat.files.upload")}
          aria-label={t("chat.files.upload")}
        >
          {uploading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-body border-t-transparent" />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
            </svg>
          )}
        </button>
        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {files.map((file) => (
              <span
                key={file._id}
                className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-2 py-0.5 text-[0.6875rem] font-medium text-body"
              >
                📎 {file.name}
                <button
                  type="button"
                  onClick={() => removeFile(file._id)}
                  disabled={uploading}
                  className="ml-0.5 text-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  title={t("common.actions.remove")}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="order-4 basis-full px-1 text-sm text-semantic-error"
        >
          {error}
        </p>
      )}
    </>
  );
}
