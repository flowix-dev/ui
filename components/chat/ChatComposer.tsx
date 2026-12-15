"use client";

import { useRef, useState } from "react";
import { ChatFile } from "@/lib/types";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import FilePicker from "./FilePicker";

interface ChatComposerProps {
  chatId: string;
  disabled: boolean;
  streaming: boolean;
  onSend: (content: string, fileIds: string[]) => void;
  onStop: () => void;
}

export default function ChatComposer({
  chatId,
  disabled,
  streaming,
  onSend,
  onStop,
}: ChatComposerProps) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<ChatFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const controlsDisabled = disabled || streaming;
  const canSend =
    !controlsDisabled && (text.trim().length > 0 || files.length > 0);

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    onSend(
      text.trim(),
      files.map((file) => file._id),
    );
    setText("");
    setFiles([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const autoResize = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    const target = event.target;
    target.style.height = "auto";
    target.style.height = `${Math.min(target.scrollHeight, 160)}px`;
  };

  return (
    <div className="border-t border-hairline-strong bg-canvas px-4 py-3">
      <div className="mx-auto flex max-w-3xl flex-wrap items-end gap-2 rounded-xl border border-hairline-strong bg-canvas-soft px-2 py-2 focus-within:border-hairline-strong">
        <FilePicker
          chatId={chatId}
          files={files}
          disabled={controlsDisabled}
          onChange={setFiles}
        />
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={autoResize}
          onKeyDown={handleKeyDown}
          disabled={controlsDisabled}
          placeholder={t("chat.composer.placeholder")}
          className="order-2 max-h-40 flex-1 resize-none bg-transparent px-1 py-1.5 text-sm text-ink placeholder:text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            className="order-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary transition hover:bg-primary-active cursor-pointer"
            title={t("common.actions.stop")}
            aria-label={t("common.actions.stop")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            className="order-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary transition hover:bg-primary-active disabled:opacity-40 disabled:hover:bg-primary cursor-pointer"
            title={t("common.actions.send")}
            aria-label={t("common.actions.send")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        )}
      </div>
      <p className="mx-auto mt-1.5 max-w-3xl text-center text-[0.6875rem] text-muted">
        {t("chat.composer.hint")}
      </p>
    </div>
  );
}
