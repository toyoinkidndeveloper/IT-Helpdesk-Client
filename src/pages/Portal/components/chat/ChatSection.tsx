import React, { useState, useRef, useEffect, useMemo } from "react";
import { useChat } from "@/hooks/useChat";
import { ChatBubble, type ReactionItem } from "./ChatBubble";
import { ChatInput } from "./ChatInput";
import { useLanguage } from "@/context/LanguageContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import { format, differenceInMinutes } from "date-fns";
import { notify } from "@/lib/toast";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Users, UserX, Trash2, ShieldAlert } from "lucide-react";

const chatSectionTranslations = {
  en: {
    title: "Discussion & Feedback",
    loading: "Loading messages...",
    empty:
      "No comments yet. Leave a message to communicate with the IT team.",
    disabledNotice:
      "This ticket has been cancelled or closed. Discussion is disabled.",
    editTimeoutError:
      "Messages older than 20 minutes can no longer be edited.",
    deleteWindowBar: "Confirm Message Deletion",
    deleteModalDesc:
      "Select how you would like to remove this message. Once deleted, this action cannot be undone.",
    deleteForEveryone: "Delete for everyone",
    deleteForMe: "Delete for me",
    cancel: "Cancel",
  },
  id: {
    title: "Diskusi & Feedback",
    loading: "Memuat pesan...",
    empty:
      "Belum ada pesan. Tinggalkan pesan untuk berkomunikasi dengan tim IT.",
    disabledNotice:
      "Tiket ini telah dibatalkan atau ditutup. Diskusi sudah tidak aktif.",
    editTimeoutError:
      "Pesan yang sudah melewati 20 menit tidak dapat diedit lagi.",
    deleteWindowBar: "Konfirmasi Penghapusan Pesan",
    deleteModalDesc:
      "Pilih metode penghapusan pesan ini. Pesan yang telah dihapus bersifat permanen dan tidak dapat dipulihkan.",
    deleteForEveryone: "Hapus untuk semua orang",
    deleteForMe: "Hapus untuk saya",
    cancel: "Batal",
  },
  ja: {
    title: "ディスカッション&フィードバック",
    loading: "メッセージを読み込み中...",
    empty:
      "まだメッセージはありません。ITチームに連絡するにはメッセージを残してください。",
    disabledNotice:
      "このチケットはキャンセルまたは終了したため、ディスカッションは無効です。",
    editTimeoutError:
      "20分以上経過したメッセージは編集できません。",
    deleteWindowBar: "メッセージ削除の確認",
    deleteModalDesc:
      "削除方法を選択してください。削除されたメッセージは完全に消去され、元に戻せません。",
    deleteForEveryone: "すべての人から削除",
    deleteForMe: "自分から削除",
    cancel: "キャンセル",
  },
};

interface ChatSectionProps {
  ticketId: string | undefined;
  ticketStatus?: string;
  currentUserId?: string | number;
}

export const ChatSection: React.FC<ChatSectionProps> = ({
  ticketId,
  ticketStatus = "OPEN",
  currentUserId,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = chatSectionTranslations[activeLang] || chatSectionTranslations.en;

  const storeUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const currentUserKey = String(
    currentUserId ?? storeUser?.id ?? storeUser?.username ?? "me"
  );

  const isTicketInactive = [
    "CANCELLED",
    "CLOSED",
    "RESOLVED",
    "DIBATALKAN",
    "SELESAI",
  ].includes(ticketStatus.toUpperCase());

  const {
    messages,
    loading,
    error,
    inputContent,
    setInputContent,
    sending,
    editingId,
    editContent,
    setEditContent,
    handleSendMessage,
    handleKeyDown,
    startEditing,
    cancelEditing,
    handleSaveEdit,
    handleDeleteMessage,
  } = useChat(ticketId);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | string | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const reactionStorageKey = ticketId ? `reactions_ticket_${ticketId}` : "";
  const [reactionsMap, setReactionsMap] = useState<
    Record<string, ReactionItem[]>
  >({});

  useEffect(() => {
    if (!reactionStorageKey) return;
    const syncReactions = () => {
      try {
        const saved = JSON.parse(
          localStorage.getItem(reactionStorageKey) || "{}"
        );
        if (saved && typeof saved === "object") {
          setReactionsMap(saved);
        }
      } catch {
        setReactionsMap({});
      }
    };
    syncReactions();
    const handleStorage = (e: StorageEvent) => {
      if (e.key === reactionStorageKey) syncReactions();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [reactionStorageKey]);

  const handleToggleReaction = (messageId: number | string, emoji: string) => {
    if (!reactionStorageKey || isTicketInactive) return;
    const msgKey = String(messageId);
    setReactionsMap((prev) => {
      const currentList = prev[msgKey] ? [...prev[msgKey]] : [];
      const existingIdx = currentList.findIndex((r) => r.emoji === emoji);

      if (existingIdx !== -1) {
        const item = currentList[existingIdx];
        const hasReacted = item.userIds.includes(currentUserKey);
        const updatedUserIds = hasReacted
          ? item.userIds.filter((id) => id !== currentUserKey)
          : [...item.userIds, currentUserKey];

        if (updatedUserIds.length === 0) {
          currentList.splice(existingIdx, 1);
        } else {
          currentList[existingIdx] = { ...item, userIds: updatedUserIds };
        }
      } else {
        currentList.push({ emoji, userIds: [currentUserKey] });
      }

      const nextMap = { ...prev, [msgKey]: currentList };
      try {
        localStorage.setItem(reactionStorageKey, JSON.stringify(nextMap));
      } catch {
        // Abaikan jika storage penuh
      }
      return nextMap;
    });
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sortedMessages = useMemo(() => {
    return [...messages].sort((a: any, b: any) => {
      const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
      const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
      if (timeA !== timeB) return timeA - timeB;
      return String(a.id).localeCompare(String(b.id), undefined, {
        numeric: true,
      });
    });
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sortedMessages.length]);

  const onSendWrapper = () => {
    if (isTicketInactive) return;
    handleSendMessage(selectedFile);
    setSelectedFile(null);
  };

  const onSaveEditWithGuard = (msgId: number | string) => {
    const targetMsg = sortedMessages.find(
      (m: any) => String(m.id) === String(msgId)
    );
    const createdAt = targetMsg?.created_at || targetMsg?.createdAt;
    if (createdAt) {
      const diffMinutes = differenceInMinutes(new Date(), new Date(createdAt));
      if (diffMinutes >= 20) {
        notify.error(lang.editTimeoutError);
        cancelEditing();
        return;
      }
    }
    handleSaveEdit(msgId);
  };

  const handleConfirmDelete = async (mode: "everyone" | "me") => {
    if (!deleteTargetId || isDeleting) return;
    setIsDeleting(true);
    try {
      await handleDeleteMessage(deleteTargetId, mode);
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/70 dark:bg-slate-950 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200/70 dark:border-slate-800">
      <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-200 mb-3 pb-3 border-b border-slate-200/70 dark:border-slate-800 text-left">
        {lang.title}
      </h3>

      <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[500px] pr-1.5 mb-3 flex flex-col justify-start">
        {loading ? (
          <div className="my-auto text-center py-8 text-sm text-slate-400 animate-pulse">
            {lang.loading}
          </div>
        ) : error ? (
          <div className="my-auto text-center py-8 text-sm text-rose-500 font-medium">
            {error}
          </div>
        ) : sortedMessages.length === 0 ? (
          <div className="my-auto flex items-center justify-center p-8 text-center">
            <p className="text-sm text-slate-400 font-medium max-w-sm leading-relaxed">
              {lang.empty}
            </p>
          </div>
        ) : (
          <div className="flex flex-col pb-2 pt-8">
            {sortedMessages.map((msg: any, idx: number) => {
              const prevMsg = idx > 0 ? sortedMessages[idx - 1] : null;

              const currSenderId = String(
                msg.user_id || msg.userId || msg.user?.id || ""
              );
              const prevSenderId = prevMsg
                ? String(
                    prevMsg.user_id ||
                      prevMsg.userId ||
                      prevMsg.user?.id ||
                      ""
                  )
                : "";

              const currTimeStr =
                msg.created_at || msg.createdAt
                  ? format(
                      new Date(msg.created_at || msg.createdAt),
                      "dd MMM yyyy, HH:mm"
                    )
                  : "";
              const prevTimeStr =
                prevMsg && (prevMsg.created_at || prevMsg.createdAt)
                  ? format(
                      new Date(prevMsg.created_at || prevMsg.createdAt),
                      "dd MMM yyyy, HH:mm"
                    )
                  : "";

              const isSameSenderAsPrev =
                Boolean(prevMsg) &&
                Boolean(currSenderId) &&
                currSenderId === prevSenderId;

              const isSameMinuteAsPrev =
                isSameSenderAsPrev && currTimeStr === prevTimeStr;

              const msgReactionKey = String(
                msg.id ??
                  `${msg.created_at || msg.createdAt || "msg"}_${
                    msg.content || msg.file_name || ""
                  }`
              );

              return (
                <ChatBubble
                  key={msgReactionKey}
                  message={msg}
                  currentUserId={currentUserId}
                  isEditing={editingId === msg.id}
                  editContent={editContent}
                  setEditContent={setEditContent}
                  onStartEdit={startEditing}
                  onCancelEdit={cancelEditing}
                  onSaveEdit={onSaveEditWithGuard}
                  onDelete={(id) => setDeleteTargetId(id)}
                  reactions={reactionsMap[msgReactionKey] || []}
                  onToggleReaction={handleToggleReaction}
                  isTicketDisabled={isTicketInactive}
                  showSenderHeader={!isSameMinuteAsPrev}
                  showAvatar={!isSameSenderAsPrev}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {isTicketInactive ? (
        <div className="p-3 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center text-xs text-slate-500 font-medium">
          {lang.disabledNotice}
        </div>
      ) : (
        <ChatInput
          value={inputContent}
          onChange={setInputContent}
          onKeyDown={handleKeyDown}
          onSend={onSendWrapper}
          sending={sending}
          file={selectedFile}
          onFileSelect={setSelectedFile}
          disabled={isTicketInactive}
        />
      )}

      {/* MODAL KONFIRMASI HAPUS (TEMA BIRU & PUTIH KORPORAT IT) */}
      <Dialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTargetId(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-[440px] p-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)]"
        >
          {/* HEADER BAR BIRU KORPORAT */}
          <div className="flex items-center justify-between bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 px-4 py-3 select-none">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ShieldAlert
                  className="w-3.5 h-3.5"
                  style={{ color: "#ffffff" }}
                />
              </span>
              <DialogTitle
                style={{ color: "#ffffff" }}
                className="text-xs sm:text-sm font-semibold tracking-wide"
              >
                {lang.deleteWindowBar}
              </DialogTitle>
            </div>

            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setDeleteTargetId(null)}
              aria-label="Close"
              style={{ color: "#ffffff" }}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/25 flex items-center justify-center text-sm font-medium transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* KONTEN UTAMA PUTIH BERSIH */}
          <div className="p-5 sm:p-6 bg-white dark:bg-slate-950">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 flex items-center justify-center shadow-xs">
                <Trash2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <DialogDescription className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed text-left pt-0.5">
                {lang.deleteModalDesc}
              </DialogDescription>
            </div>

            {/* TOMBOL AKSI BIRU & PUTIH PROFESIONAL */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmDelete("everyone")}
                style={{ color: "#ffffff" }}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 font-semibold text-xs sm:text-[13px] shadow-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>{lang.deleteForEveryone}</span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmDelete("me")}
                className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800/90 text-blue-700 dark:text-blue-300 font-semibold text-xs sm:text-[13px] border border-blue-200 dark:border-slate-700 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
              >
                <UserX className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>{lang.deleteForMe}</span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargetId(null)}
                className="w-full py-2 px-4 mt-1 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium text-xs sm:text-[13px] border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {lang.cancel}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};