import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Paperclip, X, FileText, Image as ImageIcon } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const chatInputTranslations = {
  en: {
    placeholder: "Type your message here...",
    hint: "Press Enter to send, Shift+Enter for new line",
    sending: "Sending...",
    attachTitle: "Attach media / file",
  },
  id: {
    placeholder: "Ketik pesan Anda di sini...",
    hint: "Tekan Enter untuk mengirim, Shift+Enter untuk baris baru",
    sending: "Mengirim...",
    attachTitle: "Lampirkan media / file",
  },
  ja: {
    placeholder: "ここにメッセージを入力...",
    hint: "Enterで送信、Shift+Enterで改行",
    sending: "送信中...",
    attachTitle: "ファイル添付",
  },
};

interface ChatInputProps {
  value: string;
  onChange: (val: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onSend: () => void;
  sending: boolean;
  file?: File | null;
  onFileSelect?: (file: File | null) => void;
  disabled?: boolean;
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
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = chatInputTranslations[activeLang] || chatInputTranslations.en;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect?.(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
      {file && (
        <div className="flex items-center justify-between bg-blue-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-2 truncate">
            {file.type.startsWith("image/") ? (
              <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
            ) : (
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
              {file.name}
            </span>
          </div>
          <button
            onClick={() => onFileSelect?.(null)}
            className="p-1 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-full text-slate-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="relative flex items-end gap-2">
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
          className="h-10 w-10 shrink-0 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          title={lang.attachTitle}
        >
          <Paperclip className="w-4 h-4 text-slate-500" />
        </Button>

        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={lang.placeholder}
          className="min-h-[44px] max-h-[120px] resize-none pr-3 focus-visible:ring-1 rounded-xl text-xs sm:text-sm border-slate-200 dark:border-slate-800 disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-slate-900"
          rows={1}
        />

        <Button
          onClick={onSend}
          disabled={disabled || sending || (!value.trim() && !file)}
          className="h-10 w-10 p-0 bg-blue-600 hover:bg-blue-700 text-white shrink-0 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>

      <p className="text-[10px] sm:text-[11px] text-slate-400 italic text-left">{lang.hint}</p>
    </div>
  );
};