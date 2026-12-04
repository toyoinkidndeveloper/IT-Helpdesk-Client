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
  Plus,
} from "lucide-react";
import { format, differenceInMinutes } from "date-fns";
import { MediaPreview } from "./MediaPreview";
import { useLanguage } from "@/context/LanguageContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import { getAccountAvatarKey } from "@/components/layout/profile";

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
    preview: "Preview",
    download: "Download",
    editPlaceholder: "Edit message here...",
    unavailable: "File unavailable",
    reactHint: "Tap an emote to react",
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
    preview: "Pratinjau",
    download: "Unduh",
    editPlaceholder: "Edit pesan di sini...",
    unavailable: "File tidak tersedia",
    reactHint: "Klik emote untuk menanggapi",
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
    preview: "プレビュー",
    download: "ダウンロード",
    editPlaceholder: "ここでメッセージを編集...",
    unavailable: "ファイルが利用できません",
    reactHint: "リアクションを選択",
  },
};

const QUICK_EMOTES = ["❤️", "😂", "😮", "😢", "😡", "👍"];
const EXTRA_EMOTES = ["🙏", "🎉", "🔥", "👏", "💯", "✅"];

export interface ReactionItem {
  emoji: string;
  userIds: string[];
}

interface ChatBubbleProps {
  message: any;
  currentUserId?: number | string;
  isEditing: boolean;
  editContent: string;
  setEditContent: (val: string) => void;
  onStartEdit: (msg: any) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: number | string) => void;
  onDelete: (id: number | string) => void;
  reactions?: ReactionItem[];
  onToggleReaction?: (messageId: number | string, emoji: string) => void;
  updating?: boolean;
  isTicketDisabled?: boolean;
  showSenderHeader?: boolean;
  showAvatar?: boolean;
}

function normalizeFileUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  if (/^(https?:\/\/|blob:|data:)/i.test(rawUrl)) return rawUrl;
  const apiBase =
    (import.meta as any).env?.VITE_API_URL ||
    (import.meta as any).env?.VITE_BASE_URL ||
    "";
  const cleanBase = apiBase.replace(/\/api\/?$/, "").replace(/\/$/, "");
  const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return cleanBase ? `${cleanBase}${cleanPath}` : rawUrl;
}

function extractAttachment(message: any) {
  const firstArrayItem =
    Array.isArray(message.attachments) && message.attachments.length > 0
      ? message.attachments[0]
      : null;
  const nestedObj = message.attachment || firstArrayItem || {};

  const rawUrl =
    message.file_url ||
    message.fileUrl ||
    message.attachment_url ||
    message.attachmentUrl ||
    message.media_url ||
    message.mediaUrl ||
    nestedObj.file_url ||
    nestedObj.fileUrl ||
    nestedObj.url ||
    nestedObj.path ||
    "";

  const fileName =
    message.file_name ||
    message.fileName ||
    message.attachment_name ||
    message.attachmentName ||
    nestedObj.file_name ||
    nestedObj.fileName ||
    nestedObj.name ||
    nestedObj.originalName ||
    (rawUrl ? rawUrl.split("/").pop()?.split("?")[0] : "") ||
    "";

  const fileType =
    message.file_type ||
    message.fileType ||
    message.mimeType ||
    nestedObj.file_type ||
    nestedObj.fileType ||
    nestedObj.mimeType ||
    "";

  return {
    fileUrl: normalizeFileUrl(String(rawUrl || "")),
    fileName: String(fileName || ""),
    fileType: String(fileType || ""),
  };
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
  currentUserId,
  isEditing,
  editContent,
  setEditContent,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  reactions = [],
  onToggleReaction,
  updating = false,
  isTicketDisabled = false,
  showSenderHeader = true,
  showAvatar = true,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = bubbleTranslations[activeLang] || bubbleTranslations.en;

  const storeUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const effectiveUserId = currentUserId ?? storeUser?.id;

  const [previewOpen, setPreviewOpen] = useState(false);
  const [thumbError, setThumbError] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showMoreEmotes, setShowMoreEmotes] = useState(false);

  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Tutup popup reaction picker saat klik/sentuh di luar atau tekan Escape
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

  const canEditMessage =
    isOwner &&
    Boolean(message.content?.trim()) &&
    isWithin20Minutes() &&
    !isTicketDisabled;

  const { fileUrl, fileName, fileType } = extractAttachment(message);
  const hasAttachment = Boolean(fileUrl || fileName);

  const isImageFile =
    Boolean(fileUrl) &&
    !thumbError &&
    (fileUrl.startsWith("data:image/") ||
      fileType.startsWith("image/") ||
      /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(fileName) ||
      /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(fileUrl));

  const isVideoFile =
    Boolean(fileUrl) &&
    (fileType.startsWith("video/") ||
      /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(fileName) ||
      /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(fileUrl));

  const isPdfFile =
    fileType === "application/pdf" ||
    /\.pdf$/i.test(fileName) ||
    /\.pdf$/i.test(fileUrl);

  const isStandaloneImage =
    isImageFile && !message.content?.trim() && !isEditing;

  const senderName =
    message.user?.fullName ||
    message.user?.username ||
    message.userName ||
    (isOwner ? lang.you : lang.user);

  const senderInitial = senderName.charAt(0).toUpperCase();
  const senderAvatar = !isOwner ? resolveSenderAvatar(message) : null;

  const targetMessageId =
    message.id ?? `${createdAt || "msg"}_${message.content || fileName || ""}`;

  const handleContextMenu = (e: React.MouseEvent) => {
    if (isEditing || isTicketDisabled) return;
    e.preventDefault();
    e.stopPropagation();
    setPickerOpen((prev) => !prev);
    setShowMoreEmotes(false);
  };

  const handleSelectEmote = (e: React.SyntheticEvent, emoji: string) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleReaction?.(targetMessageId, emoji);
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
    (message.content &&
      (message.content.includes("\n") || message.content.length > 42)) ||
    hasAttachment ||
    isEditing;

  const currentUserKey = String(effectiveUserId ?? storeUser?.username ?? "me");

  return (
    <>
      <div
        className={`group/msg flex w-full ${
          showSenderHeader ? "mt-4" : "mt-1.5"
        } ${isOwner ? "justify-end" : "justify-start"}`}
      >
        <div
          className={`flex items-start gap-2.5 max-w-[88%] sm:max-w-[76%] ${
            isOwner ? "flex-row-reverse" : "flex-row"
          }`}
        >
          {/* AVATAR PENGIRIM LAWAN BICARA */}
          {!isOwner && (
            <div className="w-8 h-8 shrink-0 mt-0.5">
              {showAvatar ? (
                senderAvatar ? (
                  <img
                    src={senderAvatar}
                    alt={senderName}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700 flex items-center justify-center text-xs font-bold shadow-xs">
                    {senderInitial}
                  </div>
                )
              ) : null}
            </div>
          )}

          {/* KOLOM NAMA/WAKTU + BUBBLE + POPUP REACTION + AKSI */}
          <div
            className={`relative flex flex-col ${
              isOwner ? "items-end" : "items-start"
            }`}
          >
            {showSenderHeader && (
              <div
                className={`flex flex-wrap items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-400 ${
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

            {/* FLOATING EMOTE REACTION BAR SAAT KLIK KANAN */}
            {pickerOpen && (
              <div
                ref={pickerRef}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className={`absolute -top-16 z-50 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-full px-3.5 py-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 ${
                  isOwner ? "right-0" : "left-0"
                }`}
              >
                <div className="text-[10px] text-center text-slate-400 font-medium mb-1 select-none">
                  {lang.reactHint}
                </div>
                <div className="flex items-center gap-1.5">
                  {QUICK_EMOTES.map((emoji) => {
                    const isSelected = reactions.some(
                      (r) =>
                        r.emoji === emoji && r.userIds.includes(currentUserKey)
                    );
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onPointerDown={(e) => handleSelectEmote(e, emoji)}
                        onClick={(e) => handleSelectEmote(e, emoji)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-lg transition-transform hover:scale-125 active:scale-95 cursor-pointer select-none ${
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
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="More reactions"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {showMoreEmotes && (
                  <div className="flex items-center justify-center gap-1.5 pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800">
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
              </div>
            )}

            {/* BUBBLE PESAN (KLIK KANAN UNTUK EMOTE REACTION) */}
            <div onContextMenu={handleContextMenu} className="relative">
              {isStandaloneImage ? (
                <div
                  onClick={() => setPreviewOpen(true)}
                  className="group/img relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs max-w-[230px] sm:max-w-[260px] bg-slate-100 dark:bg-slate-900"
                >
                  <img
                    src={fileUrl}
                    alt={fileName}
                    className="w-full max-h-[240px] object-cover transition-transform duration-300 group-hover/img:scale-[1.03]"
                    onError={() => setThumbError(true)}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/60 via-black/25 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-end gap-1.5">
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
                      ? "rounded-[22px] px-4 py-2.5"
                      : "rounded-full px-4 py-2"
                  } text-xs sm:text-sm ${
                    isOwner
                      ? "bg-gradient-to-b from-blue-600 to-blue-700 text-white border-blue-600/80"
                      : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-300/90 dark:border-slate-700"
                  }`}
                >
                  {isEditing ? (
                    <div className="flex flex-col gap-2 w-full min-w-[220px] sm:min-w-[280px]">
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
                          <X className="w-3.5 h-3.5 mr-1" /> {lang.cancel}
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
                      {message.content && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed text-left">
                          {message.content}
                        </p>
                      )}

                      {hasAttachment && (
                        <div className={message.content ? "mt-2" : ""}>
                          {isImageFile && (
                            <div
                              onClick={() => setPreviewOpen(true)}
                              className="group relative mb-2 cursor-pointer overflow-hidden rounded-xl border border-black/10 dark:border-white/10 max-w-[240px] bg-black/5"
                            >
                              <img
                                src={fileUrl}
                                alt={fileName}
                                className="w-full max-h-[180px] object-cover transition-transform duration-300 group-hover:scale-105"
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
                            <div className="mb-2 overflow-hidden rounded-xl border border-black/10 max-w-[260px] bg-black">
                              <video
                                src={fileUrl}
                                controls
                                preload="metadata"
                                className="w-full max-h-[180px] object-contain"
                              />
                            </div>
                          )}

                          <div
                            className={`${
                              isImageFile || isVideoFile ? "pt-2 border-t" : ""
                            } flex items-center justify-between gap-2.5 text-xs ${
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
                                {isVideoFile ? (
                                  <Film className="w-3.5 h-3.5" />
                                ) : isImageFile ? (
                                  <ImageIcon className="w-3.5 h-3.5" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5" />
                                )}
                              </div>
                              <span
                                title={fileName}
                                className="truncate font-medium max-w-[150px] sm:max-w-[200px]"
                              >
                                {fileName || "Attachment"}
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
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* BADGE REACTION EMOTE YANG TERPASANG PADA PESAN */}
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
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs shadow-xs border transition-transform hover:scale-105 cursor-pointer ${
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
            </div>

            {/* TOMBOL EDIT (HANYA JIKA <= 20 MENIT) & HAPUS */}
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