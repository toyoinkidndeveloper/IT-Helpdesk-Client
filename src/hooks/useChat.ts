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
} from "@/services/api/tickets";
import { useAppSelector } from "@/hooks/useAppSelector";
import { notify } from "@/lib/toast";

export function useChat(ticketId: number | string | undefined) {
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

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
        if (!silent) setError("Gagal memuat riwayat diskusi.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [ticketId, authUser, filterVisibleMessages]
  );

  useEffect(() => {
    loadMessages();

    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === `comments_ticket_${ticketId}` ||
        e.key === `deleted_everyone_ticket_${ticketId}` ||
        e.key === `edited_messages_ticket_${ticketId}`
      ) {
        loadMessages(true);
      }
    };

    const interval = setInterval(() => {
      loadMessages(true);
    }, 8000);

    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [ticketId, loadMessages]);

  const handleSendMessage = async (file?: File | null) => {
    if (!ticketId || sending) return;
    if (!inputContent.trim() && !file) return;

    setSending(true);
    try {
      const payload = file
        ? (() => {
            const fd = new FormData();
            fd.append("content", inputContent.trim());
            fd.append("file", file);
            return fd;
          })()
        : inputContent.trim();

      const response = await addTicketComment(ticketId, payload, {
        id: authUser?.id,
        fullName: authUser?.fullName || authUser?.username,
        username: authUser?.username,
      });

      if (response) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m.id) === String(response.id));
          return exists ? prev : [...prev, response];
        });
      }
      setInputContent("");
    } catch (err: any) {
      console.error("Gagal mengirim pesan:", err);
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
    } finally {
      setEditingId(null);
      setEditContent("");
      setUpdating(false);
    }
  };

  // Hapus permanen: mode "everyone" (semua akun) atau "me" (hanya akun saat ini)
  const handleDeleteMessage = async (
    messageId: number | string,
    mode: "everyone" | "me" = "everyone"
  ) => {
    if (!ticketId) return;
    const lang = localStorage.getItem("dms-qa-language") || "id";

    if (mode === "everyone") {
      await deleteTicketMessage(messageId);
      markDeletedForEveryone(ticketId, messageId);

      // Hapus juga dari cache komentar lokal agar bersih permanen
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

      notify.success(
        lang === "ja"
          ? "全員のチャットからメッセージが完全に削除されました"
          : lang === "en"
          ? "Message permanently deleted for everyone"
          : "Pesan dihapus permanen untuk semua orang"
      );
    } else {
      markDeletedForMe(ticketId, messageId, authUser);
      setMessages((prev) =>
        prev.filter((msg) => String(msg.id) !== String(messageId))
      );

      notify.success(
        lang === "ja"
          ? "あなたの画面からメッセージを削除しました"
          : lang === "en"
          ? "Message deleted for you"
          : "Pesan dihapus untuk saya"
      );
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
    handleSendMessage,
    handleKeyDown,
    startEditing,
    cancelEditing,
    handleSaveEdit,
    handleDeleteMessage,
  };
}