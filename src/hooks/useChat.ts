import { useState, useEffect, useCallback, KeyboardEvent } from "react";
import {
  fetchTicketMessages,
  addTicketComment,
  editTicketMessage,
  deleteTicketMessage,
  type ReplyTargetInfo,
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
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const t = useChatTranslations[activeLang] || useChatTranslations.en;

  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [inputContent, setInputContent] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editContent, setEditContent] = useState<string>("");
  const [updating, setUpdating] = useState<boolean>(false);

  const loadMessages = useCallback(
    async (silent = false) => {
      if (!ticketId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const data = await fetchTicketMessages(ticketId);
        setMessages(Array.isArray(data) ? data : []);
      } catch (err: any) {
        console.warn("Gagal memuat riwayat pesan:", err);
        if (!silent) setError(t.loadError);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [ticketId, t.loadError]
  );

  const refetchMessages = useCallback(() => {
    return loadMessages(true);
  }, [loadMessages]);

  useEffect(() => {
    loadMessages();

    const handleLocalSync = () => {
      loadMessages(true);
    };

    const interval = setInterval(() => {
      loadMessages(true);
    }, 3500);

    window.addEventListener("chat-messages-updated", handleLocalSync);
    return () => {
      window.removeEventListener("chat-messages-updated", handleLocalSync);
      clearInterval(interval);
    };
  }, [ticketId, loadMessages]);

  const handleSendMessage = async (
    file?: File | Blob | null,
    replyTo?: ReplyTargetInfo | null
  ) => {
    if (!ticketId || sending) return;
    if (!inputContent.trim() && !file) return;

    setSending(true);
    try {
      const textToSend = inputContent.trim();
      const replyToId = replyTo?.id ?? null;

      const payload = file
        ? (() => {
            const fd = new FormData();
            const isAudio =
              (file as File).type?.startsWith("audio/") ||
              /^voice-note-/i.test((file as File).name || "");
            const fallbackContent =
              textToSend ||
              (isAudio
                ? t.voiceNoteLabel
                : (file as File).name || "Attachment");
            const uploadFileName =
              file instanceof File && file.name
                ? file.name
                : `voice-note-${Date.now()}.webm`;

            fd.append("content", fallbackContent);
            fd.append("file", file, uploadFileName);
            if (replyToId !== null && replyToId !== undefined) {
              fd.append("replyToId", String(replyToId));
            }
            return fd;
          })()
        : {
            content: textToSend,
            ...(replyToId !== null && replyToId !== undefined
              ? { replyToId }
              : {}),
          };

      const response = await addTicketComment(
        ticketId,
        payload,
        {
          id: authUser?.id,
          fullName: authUser?.fullName || authUser?.username,
          username: authUser?.username,
          role: authUser?.role,
        },
        replyToId
      );

      if (response) {
        setMessages((prev) => {
          const exists = prev.some(
            (m) => String(m.id) === String(response.id)
          );
          return exists ? prev : [...prev, response];
        });
      }

      setInputContent("");
      await loadMessages(true);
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
    await deleteTicketMessage(messageId, ticketId, mode);
    setMessages((prev) =>
      prev.filter((msg) => String(msg.id) !== String(messageId))
    );
    if (mode === "everyone") {
      notify.success(t.deletedEveryone);
    } else {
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