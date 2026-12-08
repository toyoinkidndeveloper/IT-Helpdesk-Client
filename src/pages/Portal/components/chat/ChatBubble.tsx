import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Pencil,
  Trash2,
  Check,
  X,
  FileText,
  Download,
  Eye,
  Film,
  Image as ImageIcon,
  Mic,
  Plus,
  Reply,
  Copy,
} from "lucide-react";
import { format, differenceInMinutes } from "date-fns";
import { MediaPreview } from "./MediaPreview";
import { useLanguage } from "@/context/LanguageContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import { getAccountAvatarKey } from "@/components/layout/profile";
import { getMediaFromPermanentDB } from "@/utils/chatMediaStorage";
import { notify } from "@/lib/toast";
import type { ReplyTargetInfo } from "./ChatInput";

const bubbleTranslations = {
  en: {
    you: "You",
    user: "User",
    edited: "(Edited)",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    edit: "Edit",
    delete: "Delete",
    reply: "Reply",
    copy: "Copy",
    copied: "Message copied",
    preview: "Preview",
    download: "Download",
    voiceNote: "Voice Note",
    editPlaceholder: "Edit message here...",
    unavailable: "File unavailable",
    reactHint: "React or reply",
  },
  id: {
    you: "Anda",
    user: "Pengguna",
    edited: "(Telah diedit)",
    cancel: "Batal",
    save: "Simpan",
    saving: "Menyimpan...",
    edit: "Edit",
    delete: "Hapus",
    reply: "Balas",
    copy: "Salin",
    copied: "Pesan disalin",
    preview: "Pratinjau",
    download: "Unduh",
    voiceNote: "Pesan Suara",
    editPlaceholder: "Edit pesan di sini...",
    unavailable: "File tidak tersedia",
    reactHint: "Tanggapi atau balas",
  },
  ja: {
    you: "あなた",
    user: "ユーザー",
    edited: "(編集済み)",
    cancel: "キャンセル",
    save: "保存",
    saving: "保存中...",
    edit: "編集",
    delete: "削除",
    reply: "返信",
    copy: "コピー",
    copied: "コピーしました",
    preview: "プレビュー",
    download: "ダウンロード",
    voiceNote: "ボイスメッセージ",
    editPlaceholder: "ここでメッセージを編集...",
    unavailable: "ファイルが利用できません",
    reactHint: "リアクション・返信",
  },
};

const QUICK_EMOTES = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const EXTRA_EMOTES = ["🔥", "👏", "🎉", "🤔", "💯", "✅"];

export interface ReactionItem {
  emoji: string;
  userIds: string[];
}

interface ChatBubbleProps {
  message: any;
  ticketId?: string | number;
  currentUserId?: number | string;
  isEditing: boolean;
  editContent: string;
  setEditContent: (val: string) => void;
  onStartEdit: (msg: any) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: number | string) => void;
  onDelete: (id: number | string) => void;
  onReply?: (target: ReplyTargetInfo) => void;
  replyTarget?: ReplyTargetInfo | null;
  onScrollToMessage?: (targetId: string | number) => void;
  reactions?: ReactionItem[];
  onToggleReaction?: (messageId: number | string, emoji: string) => void;
  updating?: boolean;
  isTicketDisabled?: boolean;
  showSenderHeader?: boolean;
  showAvatar?: boolean;
}

function getApiOrigin(): string {
  const apiBase =
    (import.meta as any).env?.VITE_API_URL ||
    (import.meta as any).env?.VITE_BASE_URL ||
    "";
  return apiBase.replace(/\/api\/?$/, "").replace(/\/$/, "");
}

function normalizeFileUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  if (/^(https?:\/\/|blob:|data:)/i.test(rawUrl)) return rawUrl;
  const cleanBase = getApiOrigin();
  const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
}

function extractAttachment(message: any) {
  const firstArrayItem =
    Array.isArray(message.attachments) && message.attachments.length > 0
      ? message.attachments[0]
      : Array.isArray(message.media) && message.media.length > 0
      ? message.media[0]
      : Array.isArray(message.files) && message.files.length > 0
      ? message.files[0]
      : null;

  const nestedObj =
    message.attachment ||
    (typeof message.file === "object" && message.file !== null
      ? message.file
      : null) ||
    firstArrayItem ||
    {};

  const rawUrl =
    message.file_url ||
    message.fileUrl ||
    message.attachment_url ||
    message.attachmentUrl ||
    message.media_url ||
    message.mediaUrl ||
    message.document_url ||
    message.documentUrl ||
    message.file_path ||
    message.filePath ||
    (typeof message.file === "string" ? message.file : "") ||
    nestedObj.file_url ||
    nestedObj.fileUrl ||
    nestedObj.url ||
    nestedObj.file_path ||
    nestedObj.filePath ||
    nestedObj.path ||
    "";

  const fileName =
    message.file_name ||
    message.fileName ||
    message.attachment_name ||
    message.attachmentName ||
    message.original_name ||
    message.originalName ||
    nestedObj.file_name ||
    nestedObj.fileName ||
    nestedObj.name ||
    nestedObj.originalName ||
    nestedObj.original_name ||
    (rawUrl && !rawUrl.startsWith("data:") && !rawUrl.startsWith("blob:")
      ? rawUrl.split("/").pop()?.split("?")[0]
      : "") ||
    "";

  const fileType =
    message.file_type ||
    message.fileType ||
    message.mimeType ||
    message.mime_type ||
    nestedObj.file_type ||
    nestedObj.fileType ||
    nestedObj.mimeType ||
    nestedObj.mime_type ||
    "";

  const mediaKey =
    message.media_key ||
    message.mediaKey ||
    nestedObj.media_key ||
    nestedObj.mediaKey ||
    "";

  return {
    fileUrl: normalizeFileUrl(String(rawUrl || "")),
    fileName: String(fileName || ""),
    fileType: String(fileType || ""),
    mediaKey: String(mediaKey || ""),
  };
}

function searchLocalStorageMediaBackup(
  ticketId: string | number | undefined,
  fileName: string
): string {
  if (!fileName || typeof window === "undefined") return "";
  const target = fileName.trim().toLowerCase();

  try {
    // 1. Cek key spesifik jika ada
    if (ticketId) {
      const direct = localStorage.getItem(
        `chat_media_backup_${ticketId}_${fileName}`
      );
      if (direct && (direct.startsWith("data:") || direct.startsWith("http"))) {
        return direct;
      }
    }

    // 2. Telusuri penyimpanan komentar lokal jika menyimpan dataUrl
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.includes("comment") ||
        k.includes("chat") ||
        k.includes("media") ||
        k.includes("ticket")
      ) {
        const raw = localStorage.getItem(k);
        if (!raw || !raw.toLowerCase().includes(target)) continue;
        try {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.data)
            ? parsed.data
            : [];
          for (const entry of list) {
            const nameMatch =
              String(entry?.file_name || entry?.fileName || "")
                .trim()
                .toLowerCase() === target;
            const urlCandidate =
              entry?.file_url || entry?.fileUrl || entry?.dataUrl || "";
            if (
              nameMatch &&
              typeof urlCandidate === "string" &&
              (urlCandidate.startsWith("data:") ||
                urlCandidate.startsWith("http"))
            ) {
              return urlCandidate;
            }
          }
        } catch {
          // Abaikan JSON non-array
        }
      }
    }
  } catch {
    // Abaikan jika localStorage tidak dapat diakses
  }
  return "";
}

function resolveSenderAvatar(message: any): string | null {
  const directAvatar =
    message.user?.avatar ||
    message.user?.photoUrl ||
    message.user?.profilePhoto ||
    message.avatar ||
    null;
  if (directAvatar) return directAvatar;

  try {
    const senderObj = message.user || {
      id: message.user_id || message.userId,
      username: message.user?.username || message.userName,
    };
    const key = getAccountAvatarKey(senderObj);
    if (key) {
      return localStorage.getItem(key);
    }
  } catch {
    // Abaikan jika localStorage diblokir
  }
  return null;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  ticketId,
  currentUserId,
  isEditing,
  editContent,
  setEditContent,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onReply,
  replyTarget = null,
  onScrollToMessage,
  reactions = [],
  onToggleReaction,
  updating = false,
  isTicketDisabled = false,
  showSenderHeader = true,
  showAvatar = true,
}) => {
  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const lang = bubbleTranslations[activeLang] || bubbleTranslations.en;

  const storeUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const effectiveUserId = currentUserId ?? storeUser?.id;

  const [previewOpen, setPreviewOpen] = useState(false);
  const [thumbError, setThumbError] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [openMenuDownward, setOpenMenuDownward] = useState(false);
  const [showMoreEmotes, setShowMoreEmotes] = useState(false);
  const [hydratedUrl, setHydratedUrl] = useState<string>("");
  const [hydratedType, setHydratedType] = useState<string>("");

  const pickerRef = useRef<HTMLDivElement>(null);
  const bubbleContainerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleOutsidePointer = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
        setShowMoreEmotes(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPickerOpen(false);
        setShowMoreEmotes(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [pickerOpen]);

  const {
    fileUrl: rawExtractedUrl,
    fileName,
    fileType: rawFileType,
    mediaKey,
  } = extractAttachment(message);

  // Pulihkan file lama dari IndexedDB / localStorage / backend jika URL kosong atau blob: kedaluwarsa
  useEffect(() => {
    let cancelled = false;
    const needsRecovery =
      !rawExtractedUrl || rawExtractedUrl.startsWith("blob:");

    if (!needsRecovery) {
      setHydratedUrl("");
      setHydratedType("");
      return;
    }

    if (!fileName && !mediaKey) return;

    const effectiveTicketId =
      ticketId ?? message.ticket_id ?? message.ticketId;

    (async () => {
      // 1. Cek IndexedDB permanen
      const fromDb = await getMediaFromPermanentDB(
        mediaKey,
        effectiveTicketId,
        fileName
      );
      if (!cancelled && fromDb?.objectUrl) {
        setHydratedUrl(fromDb.objectUrl);
        if (fromDb.fileType) setHydratedType(fromDb.fileType);
        return;
      }

      // 2. Cek cadangan localStorage
      const fromLocal = searchLocalStorageMediaBackup(
        effectiveTicketId,
        fileName
      );
      if (!cancelled && fromLocal) {
        setHydratedUrl(fromLocal);
        return;
      }

      // 3. Coba cek folder uploads/storage statis di server backend jika fileName tersedia
      const origin = getApiOrigin();
      if (origin && fileName) {
        const encoded = encodeURIComponent(fileName);
        const candidates = [
          `${origin}/uploads/${encoded}`,
          `${origin}/storage/${encoded}`,
          `${origin}/uploads/tickets/${encoded}`,
          `${origin}/uploads/comments/${encoded}`,
        ];
        for (const candidateUrl of candidates) {
          try {
            const resp = await fetch(candidateUrl, { method: "HEAD" });
            if (resp.ok && !cancelled) {
              setHydratedUrl(candidateUrl);
              return;
            }
          } catch {
            // Lanjut ke kandidat berikutnya
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    rawExtractedUrl,
    fileName,
    mediaKey,
    ticketId,
    message.ticket_id,
    message.ticketId,
  ]);

  const resolvedRawUrl =
    rawExtractedUrl && rawExtractedUrl.startsWith("/")
      ? `${getApiOrigin()}${rawExtractedUrl}`
      : rawExtractedUrl;
  const fileUrl =
    hydratedUrl ||
    (resolvedRawUrl && !resolvedRawUrl.startsWith("blob:")
      ? resolvedRawUrl
      : resolvedRawUrl);
  const fileType = hydratedType || rawFileType;
  const hasAttachment = Boolean(fileUrl || fileName);
  const isVoiceNoteName = /^voice-note-/i.test(fileName);

  const msgSenderId = message.user_id ?? message.userId ?? message.user?.id;
  const isOwner =
    Boolean(message.is_me) ||
    Boolean(message.user?.is_me) ||
    (effectiveUserId !== undefined &&
      effectiveUserId !== null &&
      msgSenderId !== undefined &&
      msgSenderId !== null &&
      String(msgSenderId) === String(effectiveUserId)) ||
    (Boolean(storeUser?.username) &&
      Boolean(message.user?.username) &&
      String(message.user.username).toLowerCase() ===
        String(storeUser.username).toLowerCase());

  const createdAt = message.created_at || message.createdAt;
  const formattedDate = createdAt
    ? format(new Date(createdAt), "dd MMM yyyy, HH:mm")
    : "";

  const isWithin20Minutes = () => {
    if (!createdAt) return true;
    const diffMinutes = differenceInMinutes(
      new Date(nowTick),
      new Date(createdAt)
    );
    return diffMinutes < 20;
  };

  const isImageFile =
    Boolean(fileUrl) &&
    !thumbError &&
    (fileUrl.startsWith("data:image/") ||
      fileType.startsWith("image/") ||
      /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(fileName) ||
      /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(fileUrl));

  const isAudioFile =
    Boolean(fileUrl) &&
    (fileType.startsWith("audio/") ||
      fileUrl.startsWith("data:audio/") ||
      isVoiceNoteName ||
      /\.(mp3|wav|m4a|aac|oga|opus|ogg|webm)$/i.test(fileName) ||
      /\.(mp3|wav|m4a|aac|oga|opus)$/i.test(fileUrl)) &&
    !fileType.startsWith("video/");

  const isVideoFile =
    Boolean(fileUrl) &&
    !isAudioFile &&
    !isVoiceNoteName &&
    (fileType.startsWith("video/") ||
      /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(fileName) ||
      /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(fileUrl));

  const isPdfFile =
    fileType === "application/pdf" ||
    /\.pdf$/i.test(fileName) ||
    /\.pdf$/i.test(fileUrl);

  const rawText = String(message.content || "").trim();
  const isAutoVnCaption =
    isAudioFile &&
    /^(voice note|pesan suara|pesan suara \(voice note\)|ボイスノート)$/i.test(
      rawText
    );
  const displayContent = isAutoVnCaption ? "" : rawText;

  const canEditMessage =
    isOwner &&
    Boolean(displayContent) &&
    !isAudioFile &&
    isWithin20Minutes() &&
    !isTicketDisabled;

  const senderName =
    message.user?.fullName ||
    message.user?.username ||
    message.userName ||
    (isOwner ? lang.you : lang.user);

  const senderInitial = senderName.charAt(0).toUpperCase();
  const senderAvatar = !isOwner ? resolveSenderAvatar(message) : null;

  const targetMessageId =
    message.id ?? `${createdAt || "msg"}_${displayContent || fileName || ""}`;

  // Ambil data kutipan reply baik dari properti message maupun dari replyTarget
  const effectiveReply: ReplyTargetInfo | null =
    replyTarget ||
    (message.replyTo && typeof message.replyTo === "object"
      ? message.replyTo
      : message.reply_to && typeof message.reply_to === "object"
      ? {
          id: message.reply_to.id,
          senderName:
            message.reply_to.senderName ||
            message.reply_to.user?.fullName ||
            message.reply_to.user?.username ||
            lang.user,
          content: String(message.reply_to.content || ""),
          fileName:
            message.reply_to.fileName || message.reply_to.file_name || "",
          isVoiceNote: Boolean(message.reply_to.isVoiceNote),
        }
      : null);

  const isStandaloneImage =
    isImageFile && !displayContent && !effectiveReply && !isEditing;

  const openContextMenuAtBubble = () => {
    if (isEditing || isTicketDisabled) return;
    if (bubbleContainerRef.current) {
      const rect = bubbleContainerRef.current.getBoundingClientRect();
      // Jika bubble terlalu dekat ke bagian atas layar/kontainer, buka menu ke bawah agar tidak terpotong
      setOpenMenuDownward(rect.top < 170);
    }
    setPickerOpen(true);
    setShowMoreEmotes(false);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (isEditing || isTicketDisabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (pickerOpen) {
      setPickerOpen(false);
      setShowMoreEmotes(false);
    } else {
      openContextMenuAtBubble();
    }
  };

  const handleTouchStart = () => {
    if (isEditing || isTicketDisabled) return;
    longPressTimerRef.current = window.setTimeout(() => {
      openContextMenuAtBubble();
    }, 500);
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleSelectEmote = (e: React.SyntheticEvent, emoji: string) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleReaction?.(targetMessageId, emoji);
    setPickerOpen(false);
    setShowMoreEmotes(false);
  };

  const handleTriggerReply = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onReply?.({
      id: targetMessageId,
      senderName,
      content: displayContent,
      fileName: fileName || undefined,
      isVoiceNote: isAudioFile || isVoiceNoteName,
    });
    setPickerOpen(false);
    setShowMoreEmotes(false);
  };

  const handleCopyMessage = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (displayContent) {
      try {
        await navigator.clipboard.writeText(displayContent);
        notify.success(lang.copied);
      } catch {
        // Abaikan jika clipboard diblokir
      }
    }
    setPickerOpen(false);
    setShowMoreEmotes(false);
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!fileUrl) return;
    try {
      if (fileUrl.startsWith("data:") || fileUrl.startsWith("blob:")) {
        const a = document.createElement("a");
        a.href = fileUrl;
        a.download = fileName || "download";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      const res = await fetch(fileUrl);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName || "download";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (editContent.trim() && !updating && isWithin20Minutes()) {
        onSaveEdit(message.id);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancelEdit();
    }
  };

  const isMultiLine =
    (displayContent &&
      (displayContent.includes("\n") || displayContent.length > 36)) ||
    hasAttachment ||
    Boolean(effectiveReply) ||
    isEditing;

  const currentUserKey = String(
    effectiveUserId ?? storeUser?.username ?? "me"
  );

  return (
    <>
      <div
        id={`chat-msg-${targetMessageId}`}
        className={`group/msg flex w-full transition-colors duration-500 rounded-2xl ${
          showSenderHeader ? "mt-3.5 sm:mt-4" : "mt-1.5"
        } ${isOwner ? "justify-end" : "justify-start"}`}
      >
        <div
          className={`flex items-start gap-2 sm:gap-2.5 max-w-[92%] sm:max-w-[76%] ${
            isOwner ? "flex-row-reverse" : "flex-row"
          }`}
        >
          {!isOwner && (
            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 mt-0.5">
              {showAvatar ? (
                senderAvatar ? (
                  <img
                    src={senderAvatar}
                    alt={senderName}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
                  />
                ) : (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700 flex items-center justify-center text-[11px] sm:text-xs font-bold shadow-xs">
                    {senderInitial}
                  </div>
                )
              ) : null}
            </div>
          )}

          <div
            ref={bubbleContainerRef}
            className={`relative flex flex-col min-w-0 ${
              isOwner ? "items-end" : "items-start"
            }`}
          >
            {showSenderHeader && (
              <div
                className={`flex flex-wrap items-center gap-1 sm:gap-1.5 mb-1 px-1 text-[10px] sm:text-[11px] text-slate-400 ${
                  isOwner ? "justify-end" : "justify-start"
                }`}
              >
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {senderName}
                </span>
                <span>•</span>
                <span>{formattedDate}</span>
                {(message.is_edited || message.isEdited) && (
                  <span className="italic text-slate-400">{lang.edited}</span>
                )}
              </div>
            )}

            {/* MENU KLIK KANAN: REAKSI EMOJI + OPSI BALAS (REPLY) */}
            {pickerOpen && (
              <div
                ref={pickerRef}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className={`absolute ${
                  openMenuDownward ? "top-full mt-1.5" : "bottom-full mb-1.5"
                } z-50 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-2xl p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 min-w-[225px] ${
                  isOwner ? "right-0" : "left-0"
                }`}
              >
                <div className="text-[10px] text-center text-slate-400 font-medium mb-1 select-none">
                  {lang.reactHint}
                </div>

                <div className="flex items-center justify-center gap-1">
                  {QUICK_EMOTES.map((emoji) => {
                    const isSelected = reactions.some(
                      (r) =>
                        r.emoji === emoji &&
                        r.userIds.includes(currentUserKey)
                    );
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onPointerDown={(e) => handleSelectEmote(e, emoji)}
                        onClick={(e) => handleSelectEmote(e, emoji)}
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-base sm:text-lg transition-transform hover:scale-125 active:scale-95 cursor-pointer select-none ${
                          isSelected
                            ? "bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-300"
                            : "hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowMoreEmotes((prev) => !prev);
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="More reactions"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {showMoreEmotes && (
                  <div className="flex items-center justify-center gap-1 pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800">
                    {EXTRA_EMOTES.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onPointerDown={(e) => handleSelectEmote(e, emoji)}
                        onClick={(e) => handleSelectEmote(e, emoji)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-base hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-125 transition-transform cursor-pointer select-none"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* TOMBOL AKSI: BALAS PESAN (REPLY) & SALIN */}
                <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-0.5">
                  {onReply && (
                    <button
                      type="button"
                      onPointerDown={handleTriggerReply}
                      onClick={handleTriggerReply}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition-colors cursor-pointer text-left"
                    >
                      <Reply className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{lang.reply}</span>
                    </button>
                  )}

                  {displayContent && (
                    <button
                      type="button"
                      onPointerDown={handleCopyMessage}
                      onClick={handleCopyMessage}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                    >
                      <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{lang.copy}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              onContextMenu={handleContextMenu}
              onTouchStart={handleTouchStart}
              onTouchEnd={clearLongPress}
              onTouchMove={clearLongPress}
              className="relative max-w-full"
            >
              {isStandaloneImage ? (
                <div
                  onClick={() => setPreviewOpen(true)}
                  className="group/img relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs max-w-[210px] sm:max-w-[260px] bg-slate-100 dark:bg-slate-900"
                >
                  <img
                    src={fileUrl}
                    alt={fileName}
                    className="w-full max-h-[220px] sm:max-h-[240px] object-cover transition-transform duration-300 group-hover/img:scale-[1.03]"
                    onError={() => setThumbError(true)}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/60 via-black/25 to-transparent opacity-100 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-800 shadow-xs cursor-pointer"
                    >
                      <Eye className="w-3 h-3 text-blue-600" />
                      {lang.preview}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-800 shadow-xs cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-emerald-600" />
                      {lang.download}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`transition-all shadow-xs border ${
                    isMultiLine
                      ? "rounded-2xl sm:rounded-[22px] px-3 py-2 sm:px-4 sm:py-2.5"
                      : "rounded-full px-3.5 py-1.5 sm:px-4 sm:py-2"
                  } text-xs sm:text-sm ${
                    isOwner
                      ? "bg-gradient-to-b from-blue-600 to-blue-700 text-white border-blue-600/80"
                      : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-300/90 dark:border-slate-700"
                  }`}
                >
                  {/* KUTIPAN PESAN YANG DIBALAS (QUOTED REPLY) */}
                  {effectiveReply && !isEditing && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onScrollToMessage?.(effectiveReply.id);
                      }}
                      className={`w-full text-left mb-1.5 px-2.5 py-1.5 rounded-xl border-l-[3px] transition-opacity hover:opacity-90 cursor-pointer block ${
                        isOwner
                          ? "bg-black/15 border-white/85 text-white"
                          : "bg-slate-100 dark:bg-slate-800/90 border-blue-600 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <p
                        className={`text-[10px] sm:text-[11px] font-bold truncate ${
                          isOwner
                            ? "text-blue-100"
                            : "text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {effectiveReply.senderName}
                      </p>
                      <p
                        className={`text-[11px] line-clamp-2 break-words ${
                          isOwner
                            ? "text-white/90"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {effectiveReply.isVoiceNote
                          ? `🎤 ${lang.voiceNote}`
                          : effectiveReply.content ||
                            effectiveReply.fileName ||
                            "Attachment"}
                      </p>
                    </button>
                  )}

                  {isEditing ? (
                    <div className="flex flex-col gap-2 w-full min-w-[200px] sm:min-w-[280px]">
                      <Textarea
                        rows={2}
                        autoFocus
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        onKeyDown={handleEditKeyDown}
                        placeholder={lang.editPlaceholder}
                        className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 placeholder:text-slate-400 focus-visible:ring-1 rounded-xl text-xs sm:text-sm p-2.5"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={onCancelEdit}
                          disabled={updating}
                          className={`h-7 px-2.5 text-xs rounded-full cursor-pointer ${
                            isOwner
                              ? "text-white hover:bg-white/15 hover:text-white"
                              : "text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <X className="w-3.5 h-3.5 mr-1" />
                          {lang.cancel}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onSaveEdit(message.id)}
                          disabled={
                            updating ||
                            !editContent.trim() ||
                            !isWithin20Minutes()
                          }
                          className="h-7 px-3 text-xs bg-emerald-500 hover:bg-emerald-600 text-white rounded-full shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          {updating ? lang.saving : lang.save}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {displayContent && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed text-left">
                          {displayContent}
                        </p>
                      )}

                      {hasAttachment && (
                        <div className={displayContent ? "mt-2" : ""}>
                          {isImageFile && (
                            <div
                              onClick={() => setPreviewOpen(true)}
                              className="group relative mb-2 cursor-pointer overflow-hidden rounded-xl border border-black/10 dark:border-white/10 max-w-[210px] sm:max-w-[240px] bg-black/5"
                            >
                              <img
                                src={fileUrl}
                                alt={fileName}
                                className="w-full max-h-[160px] sm:max-h-[180px] object-cover transition-transform duration-300 group-hover:scale-105"
                                onError={() => setThumbError(true)}
                              />
                              <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm">
                                  <Eye className="w-3 h-3 text-blue-600" />
                                  {lang.preview}
                                </span>
                              </div>
                            </div>
                          )}

                          {isVideoFile && (
                            <div className="mb-2 overflow-hidden rounded-xl border border-black/10 max-w-[220px] sm:max-w-[260px] bg-black">
                              <video
                                src={fileUrl}
                                controls
                                preload="metadata"
                                className="w-full max-h-[170px] sm:max-h-[180px] object-contain"
                              />
                            </div>
                          )}

                          {isAudioFile ? (
                            <div className="space-y-1.5 w-[205px] xs:w-[225px] sm:w-[260px] max-w-full">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold opacity-95">
                                <span className="inline-flex items-center gap-1.5 truncate">
                                  <Mic className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    {lang.voiceNote}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={handleDownload}
                                  title={lang.download}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer shrink-0 ${
                                    isOwner
                                      ? "bg-white/15 hover:bg-white/25 text-white"
                                      : "bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 text-slate-700 dark:text-slate-200"
                                  }`}
                                >
                                  <Download className="w-3 h-3" />
                                  {lang.download}
                                </button>
                              </div>
                              <audio
                                src={fileUrl}
                                controls
                                preload="metadata"
                                className="h-9 w-full rounded-lg"
                              />
                            </div>
                          ) : (
                            <div
                              className={`${
                                isImageFile || isVideoFile
                                  ? "pt-2 border-t"
                                  : ""
                              } flex items-center justify-between gap-2 text-xs ${
                                isOwner
                                  ? "border-white/20"
                                  : "border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                    isOwner
                                      ? "bg-white/15 text-white"
                                      : isPdfFile
                                      ? "bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                                      : isImageFile
                                      ? "bg-blue-100 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400"
                                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                  }`}
                                >
                                  {isVoiceNoteName ? (
                                    <Mic className="w-3.5 h-3.5" />
                                  ) : isVideoFile ? (
                                    <Film className="w-3.5 h-3.5" />
                                  ) : isImageFile ? (
                                    <ImageIcon className="w-3.5 h-3.5" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5" />
                                  )}
                                </div>
                                <span
                                  className="truncate font-medium max-w-[130px] sm:max-w-[200px]"
                                  title={fileName}
                                >
                                  {isVoiceNoteName
                                    ? lang.voiceNote
                                    : fileName || "Attachment"}
                                </span>
                              </div>

                              {fileUrl ? (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewOpen(true)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                                      isOwner
                                        ? "bg-white/15 hover:bg-white/25 text-white"
                                        : "bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-slate-700 dark:text-slate-200"
                                    }`}
                                    title={lang.preview}
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span className="hidden sm:inline">
                                      {lang.preview}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleDownload}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                                      isOwner
                                        ? "bg-white/15 hover:bg-white/25 text-white"
                                        : "bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 text-slate-700 dark:text-slate-200"
                                    }`}
                                    title={lang.download}
                                  >
                                    <Download className="w-3 h-3" />
                                    <span className="hidden sm:inline">
                                      {lang.download}
                                    </span>
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] italic opacity-75 shrink-0">
                                  {lang.unavailable}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {reactions.length > 0 && (
              <div
                className={`flex flex-wrap items-center gap-1 -mt-2 relative z-10 px-2 ${
                  isOwner ? "justify-end" : "justify-start"
                }`}
              >
                {reactions.map((r) => {
                  const reactedByMe = r.userIds.includes(currentUserKey);
                  return (
                    <button
                      key={r.emoji}
                      type="button"
                      onClick={() =>
                        onToggleReaction?.(targetMessageId, r.emoji)
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] shadow-xs border transition-transform hover:scale-105 cursor-pointer ${
                        reactedByMe
                          ? "bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span>{r.emoji}</span>
                      {r.userIds.length > 1 && (
                        <span className="text-[10px] font-bold">
                          {r.userIds.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {isOwner && !isEditing && !isTicketDisabled && (
              <div className="flex items-center gap-2.5 mt-1 px-1.5 text-[11px] text-slate-400">
                {!showSenderHeader &&
                  (message.is_edited || message.isEdited) && (
                    <span className="italic text-[10px] text-slate-400">
                      {lang.edited}
                    </span>
                  )}

                {canEditMessage && (
                  <button
                    type="button"
                    onClick={() => onStartEdit(message)}
                    className="hover:text-blue-600 flex items-center gap-1 transition-colors cursor-pointer font-medium"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{lang.edit}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  className="hover:text-rose-600 flex items-center gap-1 transition-colors cursor-pointer font-medium"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{lang.delete}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {previewOpen && fileUrl && (
        <MediaPreview
          fileUrl={fileUrl}
          fileName={fileName}
          fileType={fileType}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  );
};