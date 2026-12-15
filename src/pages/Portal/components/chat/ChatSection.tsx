import React, { useState, useRef, useEffect, useMemo } from "react";
import { useChat } from "@/hooks/useChat";
import { ChatBubble } from "./ChatBubble";
import { ChatInput, type ReplyTargetInfo } from "./ChatInput";
import { VoiceNoteRecorder } from "@/components/VoiceNoteRecorder";
import { useLanguage } from "@/context/LanguageContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import { getAccountAvatarKey } from "@/components/layout/profile";
import { format, differenceInMinutes } from "date-fns";
import { notify } from "@/lib/toast";
import { translateTicketSystemText } from "@/utils/ticketActivityNotifications";
import {
  deleteTicketMessage,
  toggleCommentReaction,
} from "@/services/api/tickets";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Users,
  UserX,
  Trash2,
  ShieldAlert,
  Clock,
  Lock,
} from "lucide-react";

const chatSectionTranslations = {
  en: {
    title: "Discussion & Feedback",
    loading: "Loading messages...",
    empty:
      "No comments yet. Leave a message to communicate with the IT team.",
    disabledNotice:
      "This ticket has been cancelled or closed. Discussion is disabled.",
    waitingTakeNotice:
      "You can keep sending messages or attachments regarding your issue. Replies from IT Support will appear once an Admin / Superadmin takes this ticket.",
    staffMustTakeNotice:
      'You must click the "Take Ticket" button first before starting the conversation with the user.',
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
    waitingTakeNotice:
      "Anda tetap dapat mengirim pesan atau lampiran terkait kendala Anda. Balasan dari Admin / Superadmin akan muncul setelah tiket ini diambil (Take).",
    staffMustTakeNotice:
      'Anda harus menekan tombol "Take Ticket" terlebih dahulu untuk memulai percakapan dengan pengguna.',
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
    title: "ディスカッション & フィードバック",
    loading: "メッセージを読み込み中...",
    empty:
      "まだメッセージはありません。ITチームに連絡するにはメッセージを残してください。",
    disabledNotice:
      "このチケットはキャンセルまたは終了したため、ディスカッションは無効です。",
    waitingTakeNotice:
      "問題に関するメッセージやファイルの送信は引き続き可能です。管理者またはスーパー管理者がチケットを担当 (Take) すると返信が表示されます。",
    staffMustTakeNotice:
      "ユーザーとの会話を開始するには、先に「チケットを担当 (Take)」ボタンをクリックしてください。",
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
  isTicketTaken?: boolean;
  requesterId?: string | number;
  isStaffView?: boolean;
}

export const ChatSection: React.FC<ChatSectionProps> = ({
  ticketId,
  ticketStatus = "OPEN",
  currentUserId,
  isTicketTaken = true,
  isStaffView = false,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang =
    chatSectionTranslations[activeLang] || chatSectionTranslations.en;

  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const [, setProfileVersion] = useState(0);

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
    refetchMessages,
  } = useChat(ticketId) as any;

  const hasTakeConfirmationInMessages = useMemo(() => {
    const list = Array.isArray(messages) ? messages : [];
    return list.some((m: any) =>
      /\[(?:Konfirmasi|Confirmation|確認)[^\]]*\]\s*(?:Tiket diambil|Ticket taken|チケットを担当)/i.test(
        String(m?.content || "")
      )
    );
  }, [messages]);

  const effectiveTicketTaken = Boolean(
    isTicketTaken || hasTakeConfirmationInMessages
  );
  const isStaffLocked =
    isStaffView && !effectiveTicketTaken && !isTicketInactive;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isRecordingVN, setIsRecordingVN] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ReplyTargetInfo | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | string | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [reactingKey, setReactingKey] = useState<string | null>(null);

  // Sinkronisasi real-time lintas perangkat & pembaruan profil
  useEffect(() => {
    const handleProfileUpdate = () => {
      setProfileVersion((v) => v + 1);
      if (typeof refetchMessages === "function") refetchMessages();
    };
    window.addEventListener("profile-data-updated", handleProfileUpdate);
    window.addEventListener("profile-avatar-updated", handleProfileUpdate);

    if (!ticketId || typeof refetchMessages !== "function") {
      return () => {
        window.removeEventListener("profile-data-updated", handleProfileUpdate);
        window.removeEventListener(
          "profile-avatar-updated",
          handleProfileUpdate
        );
      };
    }

    const handleSync = () => refetchMessages();
    window.addEventListener("chat-messages-updated", handleSync);
    const poll = setInterval(handleSync, 3000);
    return () => {
      window.removeEventListener("profile-data-updated", handleProfileUpdate);
      window.removeEventListener("profile-avatar-updated", handleProfileUpdate);
      window.removeEventListener("chat-messages-updated", handleSync);
      clearInterval(poll);
    };
  }, [ticketId, refetchMessages]);

  const handleToggleReaction = async (
    messageId: number | string,
    emoji: string
  ) => {
    if (!ticketId || isTicketInactive || isStaffLocked) return;
    const lockKey = `${messageId}-${emoji}`;
    if (reactingKey === lockKey) return;

    setReactingKey(lockKey);
    try {
      await toggleCommentReaction(ticketId, messageId, emoji);
      if (typeof refetchMessages === "function") {
        await refetchMessages();
      }
    } catch (err: any) {
      notify.error(err?.message || "Gagal memperbarui reaksi");
    } finally {
      setReactingKey(null);
    }
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sortedMessages = useMemo(() => {
    const list = Array.isArray(messages) ? messages : [];
    return [...list].sort((a: any, b: any) => {
      const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
      const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
      if (timeA !== timeB) return timeA - timeB;
      return Number(a.id) - Number(b.id);
    });
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sortedMessages.length]);

  const onSendWrapper = async () => {
    if (isTicketInactive || isStaffLocked) return;
    const fileToSend = selectedFile;
    const activeReply = replyingTo;
    await handleSendMessage(fileToSend, activeReply);
    setSelectedFile(null);
    setReplyingTo(null);
    if (typeof refetchMessages === "function") {
      await refetchMessages();
    }
  };

  const onInputKeyDownWrapper = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sending && (String(inputContent || "").trim() || selectedFile)) {
        onSendWrapper();
      }
      return;
    }
    handleKeyDown?.(e);
  };

  const handleScrollToMessage = (targetId: string | number) => {
    const el = document.getElementById(`chat-msg-${targetId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("bg-blue-100/70", "dark:bg-blue-900/40");
    window.setTimeout(() => {
      el.classList.remove("bg-blue-100/70", "dark:bg-blue-900/40");
    }, 1400);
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
    if (!deleteTargetId || !ticketId || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteTicketMessage(deleteTargetId, ticketId, mode);
      if (typeof refetchMessages === "function") {
        await refetchMessages();
      }
    } catch (err: any) {
      notify.error(err?.message || "Gagal menghapus pesan");
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  const activeUserAvatarKey = getAccountAvatarKey(authUser);
  const activeUserLocalAvatar = activeUserAvatarKey
    ? localStorage.getItem(activeUserAvatarKey)
    : null;

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50/70 dark:bg-slate-950 rounded-2xl p-3 sm:p-5 shadow-xs border border-slate-200/70 dark:border-slate-800 overflow-hidden">
      <h3 className="text-sm sm:text-lg font-bold text-slate-800 dark:text-slate-200 mb-2.5 sm:mb-3 pb-2.5 sm:pb-3 border-b border-slate-200/70 dark:border-slate-800 text-left shrink-0">
        {lang.title}
      </h3>

      {!isStaffView && !effectiveTicketTaken && !isTicketInactive && (
        <div className="mb-2.5 sm:mb-3 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-start gap-2 text-left shrink-0">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[11px] sm:text-xs font-medium text-amber-800 dark:text-amber-200 leading-snug sm:leading-relaxed">
            {lang.waitingTakeNotice}
          </p>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-1 mb-2.5 sm:mb-3 flex flex-col justify-start">
        {loading ? (
          <div className="my-auto text-center py-8 text-xs sm:text-sm text-slate-400 animate-pulse">
            {lang.loading}
          </div>
        ) : error ? (
          <div className="my-auto text-center py-8 text-xs sm:text-sm text-rose-500 font-medium">
            {error}
          </div>
        ) : sortedMessages.length === 0 ? (
          <div className="my-auto flex items-center justify-center p-6 sm:p-8 text-center">
            <p className="text-xs sm:text-sm text-slate-400 font-medium max-w-sm leading-relaxed">
              {lang.empty}
            </p>
          </div>
        ) : (
          <div className="flex flex-col pb-2 pt-2 sm:pt-4">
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

              const isCurrentAuthSender =
                authUser &&
                currSenderId &&
                String(authUser.id) === currSenderId;

              const baseUser = msg.user || {};
              const avatarStorageKey = getAccountAvatarKey({
                id: currSenderId,
                username: baseUser.username,
              });
              const cachedAvatar = avatarStorageKey
                ? localStorage.getItem(avatarStorageKey)
                : null;

              const resolvedSenderName =
                (isCurrentAuthSender &&
                  (authUser.fullName || authUser.name)) ||
                baseUser.fullName ||
                baseUser.name ||
                baseUser.username ||
                msg.senderName ||
                "User";

              const resolvedSenderAvatar =
                (isCurrentAuthSender &&
                  (authUser.avatar ||
                    authUser.photoUrl ||
                    activeUserLocalAvatar)) ||
                baseUser.avatar ||
                baseUser.photoUrl ||
                baseUser.profilePhoto ||
                cachedAvatar ||
                msg.senderAvatar ||
                null;

              const localizedMessage = {
                ...msg,
                senderName: resolvedSenderName,
                senderAvatar: resolvedSenderAvatar,
                user: {
                  ...baseUser,
                  id: baseUser.id ?? currSenderId,
                  name: resolvedSenderName,
                  fullName: resolvedSenderName,
                  avatar: resolvedSenderAvatar,
                  photoUrl: resolvedSenderAvatar,
                },
                content: msg.content
                  ? translateTicketSystemText(msg.content, activeLang)
                  : msg.content,
              };

              return (
                <ChatBubble
                  key={String(msg.id)}
                  message={localizedMessage}
                  ticketId={ticketId}
                  currentUserId={currentUserId}
                  isEditing={editingId === msg.id}
                  editContent={editContent}
                  setEditContent={setEditContent}
                  onStartEdit={startEditing}
                  onCancelEdit={cancelEditing}
                  onSaveEdit={onSaveEditWithGuard}
                  onDelete={(id) => setDeleteTargetId(id)}
                  onReply={(target) => setReplyingTo(target)}
                  replyTarget={msg.replyTo || null}
                  onScrollToMessage={handleScrollToMessage}
                  reactions={Array.isArray(msg.reactions) ? msg.reactions : []}
                  onToggleReaction={handleToggleReaction}
                  isTicketDisabled={isTicketInactive || isStaffLocked}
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
        <div className="shrink-0 p-2.5 sm:p-3 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center text-[11px] sm:text-xs text-slate-500 font-medium">
          {lang.disabledNotice}
        </div>
      ) : isStaffLocked ? (
        <div className="shrink-0 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl flex items-center justify-center gap-2 text-[11px] sm:text-xs text-amber-800 dark:text-amber-200 font-medium">
          <Lock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{lang.staffMustTakeNotice}</span>
        </div>
      ) : (
        <div className="shrink-0 w-full flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-1.5 sm:px-2.5 sm:py-2 shadow-xs">
          <div
            className={
              isRecordingVN
                ? "flex-1 w-full min-w-0 flex items-center"
                : "shrink-0 flex items-center"
            }
          >
            <VoiceNoteRecorder
              disabled={sending}
              onRecordingStateChange={setIsRecordingVN}
              onSendVoiceNote={async (audioFile) => {
                await handleSendMessage(audioFile, replyingTo);
                setReplyingTo(null);
                if (typeof refetchMessages === "function") {
                  await refetchMessages();
                }
              }}
            />
          </div>

          {!isRecordingVN && (
            <div className="flex-1 min-w-0">
              <ChatInput
                value={inputContent}
                onChange={setInputContent}
                onKeyDown={onInputKeyDownWrapper}
                onSend={onSendWrapper}
                sending={sending}
                file={selectedFile}
                onFileSelect={setSelectedFile}
                disabled={isTicketInactive}
                replyingTo={replyingTo}
                onCancelReply={() => setReplyingTo(null)}
              />
            </div>
          )}
        </div>
      )}

      {/* DIALOG KONFIRMASI HAPUS PESAN */}
      <Dialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTargetId(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-[calc(100vw-2rem)] sm:max-w-[440px] p-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)]"
        >
          <div className="flex items-center justify-between bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 px-4 py-3 select-none">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-3.5 h-3.5 text-white" />
              </span>
              <DialogTitle className="text-xs sm:text-sm font-semibold tracking-wide text-white">
                {lang.deleteWindowBar}
              </DialogTitle>
            </div>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setDeleteTargetId(null)}
              aria-label="Close"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm font-medium text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="p-4 sm:p-6 bg-white dark:bg-slate-950">
            <div className="flex items-start gap-3 sm:gap-4 mb-5 sm:mb-6">
              <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 flex items-center justify-center shadow-xs">
                <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <DialogDescription className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed text-left pt-0.5">
                {lang.deleteModalDesc}
              </DialogDescription>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmDelete("everyone")}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-[13px] transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>{lang.deleteForEveryone}</span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmDelete("me")}
                className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800/90 text-blue-700 dark:text-blue-300 font-semibold text-xs sm:text-[13px] border border-blue-200 dark:border-slate-700 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <UserX className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>{lang.deleteForMe}</span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTargetId(null)}
                className="w-full py-2 px-4 mt-1 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-[13px] border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer disabled:opacity-60"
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