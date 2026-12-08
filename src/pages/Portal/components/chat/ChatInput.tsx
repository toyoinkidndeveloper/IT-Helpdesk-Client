import React, { useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Send,
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Reply,
  Mic,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const chatInputTranslations = {
  en: {
    placeholder: "Type your message here...",
    hint: "Press Enter to send, Shift+Enter for new line",
    sending: "Sending...",
    attachTitle: "Attach media / file",
    replyingTo: "Replying to",
    voiceNote: "Voice Note",
    attachment: "Attachment",
  },
  id: {
    placeholder: "Ketik pesan Anda di sini...",
    hint: "Tekan Enter untuk mengirim, Shift+Enter untuk baris baru",
    sending: "Mengirim...",
    attachTitle: "Lampirkan media / file",
    replyingTo: "Membalas",
    voiceNote: "Pesan Suara",
    attachment: "Lampiran",
  },
  ja: {
    placeholder: "ここにメッセージを入力...",
    hint: "Enterで送信、Shift+Enterで改行",
    sending: "送信中...",
    attachTitle: "ファイル添付",
    replyingTo: "返信先:",
    voiceNote: "ボイスメッセージ",
    attachment: "添付ファイル",
  },
};

export interface ReplyTargetInfo {
  id: string | number;
  senderName: string;
  content: string;
  fileName?: string;
  isVoiceNote?: boolean;
}

interface ChatInputProps {
  value: string;
  onChange: (val: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onSend: () => void;
  sending: boolean;
  file?: File | null;
  onFileSelect?: (file: File | null) => void;
  disabled?: boolean;
  replyingTo?: ReplyTargetInfo | null;
  onCancelReply?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChange,
  onKeyDown,
  onSend,
  sending,
  file,
  onFileSelect,
  disabled = false,
  replyingTo = null,
  onCancelReply,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = chatInputTranslations[activeLang] || chatInputTranslations.en;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (replyingTo && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [replyingTo]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect?.(e.target.files[0]);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-1.5">
      {replyingTo && (
        <div className="flex items-center justify-between gap-2 bg-slate-100/90 dark:bg-slate-800/90 px-3 py-1.5 rounded-xl border-l-4 border-l-blue-600 border border-slate-200/80 dark:border-slate-700 text-xs animate-in fade-in duration-150">
          <div className="flex items-start gap-2 min-w-0 text-left">
            <Reply className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 truncate">
                {lang.replyingTo} {replyingTo.senderName}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate flex items-center gap-1">
                {replyingTo.isVoiceNote ? (
                  <>
                    <Mic className="w-3 h-3 inline shrink-0" />
                    <span>{lang.voiceNote}</span>
                  </>
                ) : replyingTo.content ? (
                  replyingTo.content
                ) : (
                  replyingTo.fileName || lang.attachment
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-500 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {file && (
        <div className="flex items-center justify-between gap-2 bg-blue-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {file.type.startsWith("image/") ? (
              <ImageIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
            ) : (
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
            )}
            <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
              {file.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onFileSelect?.(null)}
            className="p-1 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-full text-slate-500 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="relative flex items-center gap-1.5 sm:gap-2 min-w-0">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          disabled={disabled}
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
        />

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          title={lang.attachTitle}
        >
          <Paperclip className="w-4 h-4 text-slate-500" />
        </Button>

        <Textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={lang.placeholder}
          className="flex-1 min-w-0 min-h-[38px] sm:min-h-[42px] max-h-[110px] py-2 px-3 resize-none focus-visible:ring-1 rounded-xl text-xs sm:text-sm leading-snug border-slate-200 dark:border-slate-800 disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-slate-900"
        />

        <Button
          type="button"
          onClick={onSend}
          disabled={disabled || sending || (!value.trim() && !file)}
          className="h-9 w-9 sm:h-10 sm:w-10 p-0 bg-blue-600 hover:bg-blue-700 text-white shrink-0 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>

      <p className="hidden sm:block text-[10px] sm:text-[11px] text-slate-400 italic text-left px-1">
        {lang.hint}
      </p>
    </div>
  );
};