import { useState, useEffect, useCallback, KeyboardEvent } from "react";
import {
  fetchTicketMessages,
  addTicketComment,
  editTicketMessage,
  deleteTicketMessage,
  getDeletedForEveryoneIds,
  markDeletedForEveryone,
  getDeletedForMeIds,
  markDeletedForMe,
  type TicketReplyMeta,
} from "@/services/api/tickets";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLanguage } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

const useChatTranslations = {
  en: {
    loadError: "Failed to load discussion history.",
    sendError: "Failed to send message",
    voiceNoteLabel: "Voice Note",
    deletedEveryone: "Message permanently deleted for everyone",
    deletedMe: "Message deleted for you",
  },
  id: {
    loadError: "Gagal memuat riwayat diskusi.",
    sendError: "Gagal mengirim pesan",
    voiceNoteLabel: "Pesan Suara (Voice Note)",
    deletedEveryone: "Pesan dihapus permanen untuk semua orang",
    deletedMe: "Pesan dihapus untuk saya",
  },
  ja: {
    loadError: "ディスカッション履歴の読み込みに失敗しました。",
    sendError: "メッセージの送信に失敗しました",
    voiceNoteLabel: "ボイスノート",
    deletedEveryone: "全員のチャットからメッセージが完全に削除されました",
    deletedMe: "あなたの画面からメッセージを削除しました",
  },
};

export function useChat(ticketId: number | string | undefined) {
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const t = useChatTranslations[activeLang] || useChatTranslations.en;

  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [inputContent, setInputContent] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editContent, setEditContent] = useState<string>("");
  const [updating, setUpdating] = useState<boolean>(false);

  const filterVisibleMessages = useCallback(
    (list: any[]) => {
      if (!ticketId) return list;
      const hiddenEveryone = getDeletedForEveryoneIds(ticketId);
      const hiddenForMe = getDeletedForMeIds(ticketId, authUser);
      return list.filter((msg) => {
        const msgIdStr = String(msg.id);
        return !hiddenEveryone.has(msgIdStr) && !hiddenForMe.has(msgIdStr);
      });
    },
    [ticketId, authUser]
  );

  const loadMessages = useCallback(
    async (silent = false) => {
      if (!ticketId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const data = await fetchTicketMessages(ticketId, authUser);
        setMessages(filterVisibleMessages(data));
      } catch (err: any) {
        console.warn("Gagal memuat riwayat pesan:", err);
        if (!silent) setError(t.loadError);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [ticketId, authUser, filterVisibleMessages, t.loadError]
  );

  const refetchMessages = useCallback(() => {
    return loadMessages(true);
  }, [loadMessages]);

  useEffect(() => {
    loadMessages();

    const handleStorageChange = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === `comments_ticket_${ticketId}` ||
        e.key === `deleted_everyone_ticket_${ticketId}` ||
        e.key === `edited_messages_ticket_${ticketId}` ||
        e.key === "ticket_overrides_permanent"
      ) {
        loadMessages(true);
      }
    };

    const handleLocalSync = () => {
      loadMessages(true);
    };

    const interval = setInterval(() => {
      loadMessages(true);
    }, 4000);

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("chat-messages-updated", handleLocalSync);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("chat-messages-updated", handleLocalSync);
      clearInterval(interval);
    };
  }, [ticketId, loadMessages]);

  const handleSendMessage = async (
    file?: File | null,
    replyTo?: TicketReplyMeta | null
  ) => {
    if (!ticketId || sending) return;
    if (!inputContent.trim() && !file) return;

    setSending(true);
    try {
      const textToSend = inputContent.trim();
      const payload = file
        ? (() => {
            const fd = new FormData();
            const fallbackContent =
              textToSend ||
              (file.type.startsWith("audio/")
                ? t.voiceNoteLabel
                : file.name);
            fd.append("content", fallbackContent);
            fd.append("file", file);
            if (replyTo) {
              fd.append("replyTo", JSON.stringify(replyTo));
            }
            return fd;
          })()
        : replyTo
        ? { content: textToSend, replyTo }
        : textToSend;

      const response = await addTicketComment(ticketId, payload, {
        id: authUser?.id,
        fullName: authUser?.fullName || authUser?.username,
        username: authUser?.username,
        role: authUser?.role,
      });

      if (response) {
        setMessages((prev) => {
          const exists = prev.some(
            (m) => String(m.id) === String(response.id)
          );
          return exists ? prev : [...prev, response];
        });
        setInputContent("");
        await loadMessages(true);
      }
    } catch (err: any) {
      console.error("Gagal mengirim pesan:", err);
      notify.error(err?.message || t.sendError);
      throw err;
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const startEditing = (message: any) => {
    setEditingId(message.id);
    setEditContent(message.content || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditContent("");
  };

  const handleSaveEdit = async (messageId: number | string) => {
    if (!editContent.trim() || updating || !ticketId) return;
    setUpdating(true);
    const updatedContent = editContent.trim();

    try {
      await editTicketMessage(messageId, updatedContent, ticketId);

      setMessages((prev) =>
        prev.map((msg) =>
          String(msg.id) === String(messageId)
            ? { ...msg, content: updatedContent, is_edited: true }
            : msg
        )
      );

      const localCommentsKey = `comments_ticket_${ticketId}`;
      const localMessages = JSON.parse(
        localStorage.getItem(localCommentsKey) || "[]"
      );
      const updatedLocal = localMessages.map((msg: any) =>
        String(msg.id) === String(messageId)
          ? { ...msg, content: updatedContent, is_edited: true }
          : msg
      );
      localStorage.setItem(localCommentsKey, JSON.stringify(updatedLocal));
      window.dispatchEvent(new Event("chat-messages-updated"));
    } finally {
      setEditingId(null);
      setEditContent("");
      setUpdating(false);
    }
  };

  const handleDeleteMessage = async (
    messageId: number | string,
    mode: "everyone" | "me" = "everyone"
  ) => {
    if (!ticketId) return;

    if (mode === "everyone") {
      await deleteTicketMessage(messageId);
      markDeletedForEveryone(ticketId, messageId);

      try {
        const localCommentsKey = `comments_ticket_${ticketId}`;
        const localMessages = JSON.parse(
          localStorage.getItem(localCommentsKey) || "[]"
        );
        const filteredLocal = localMessages.filter(
          (msg: any) => String(msg.id) !== String(messageId)
        );
        localStorage.setItem(localCommentsKey, JSON.stringify(filteredLocal));
      } catch {
        // Abaikan
      }

      setMessages((prev) =>
        prev.filter((msg) => String(msg.id) !== String(messageId))
      );
      notify.success(t.deletedEveryone);
    } else {
      markDeletedForMe(ticketId, messageId, authUser);
      setMessages((prev) =>
        prev.filter((msg) => String(msg.id) !== String(messageId))
      );
      notify.success(t.deletedMe);
    }
  };

  return {
    messages,
    loading,
    error,
    inputContent,
    setInputContent,
    sending,
    editingId,
    editContent,
    setEditContent,
    updating,
    loadMessages,
    refetchMessages,
    handleSendMessage,
    handleKeyDown,
    startEditing,
    cancelEditing,
    handleSaveEdit,
    handleDeleteMessage,
  };
}