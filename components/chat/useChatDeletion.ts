"use client";

import { useCallback } from "react";
import { useAppDispatch } from "@/lib/hooks";
import { deleteChat } from "@/store/chatSlice";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useToast } from "@/components/feedback/ToastProvider";

export function useChatDeletion(): (chatId: string) => Promise<void> {
  const dispatch = useAppDispatch();
  const toast = useToast();
  const { t } = useI18n();

  return useCallback(
    async (chatId: string): Promise<void> => {
      const result = await dispatch(deleteChat(chatId));
      if (deleteChat.fulfilled.match(result)) {
        toast.success(t("chat.sidebar.deleted"));
      } else {
        toast.error(t("common.errors.delete"));
      }
    },
    [dispatch, toast, t],
  );
}
