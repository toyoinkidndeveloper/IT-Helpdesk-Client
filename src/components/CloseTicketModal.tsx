import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CheckCircle2, AlertCircle } from "lucide-react";

const closeModalTranslations = {
  en: {
    title: "Close Ticket",
    desc: "Please provide a clear reason or resolution statement before closing this ticket.",
    label: "Closing Reason / Resolution",
    placeholder: "Example: Issue resolved after resetting user credentials...",
    requiredError: "Closing reason is required.",
    cancel: "Cancel",
    submit: "Submit & Close Ticket",
    submitting: "Closing...",
  },
  id: {
    title: "Tutup Tiket",
    desc: "Harap isi alasan penutupan atau pernyataan penyelesaian sebelum menutup tiket ini.",
    label: "Alasan Menutup Tiket",
    placeholder: "Contoh: Kendala telah diselesaikan setelah reset akun...",
    requiredError: "Alasan menutup tiket wajib diisi.",
    cancel: "Batal",
    submit: "Kirim & Tutup Tiket",
    submitting: "Menutup...",
  },
  ja: {
    title: "チケットを閉じる",
    desc: "チケットを閉じる前に、クローズ理由または解決内容を入力してください。",
    label: "クローズ理由 / 解決内容",
    placeholder: "例：アカウントのリセットにより問題が解決しました...",
    requiredError: "クローズ理由の入力は必須です。",
    cancel: "キャンセル",
    submit: "送信してチケットを閉じる",
    submitting: "処理中...",
  },
};

interface CloseTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmClose: (reason: string) => Promise<void> | void;
  isSubmitting?: boolean;
}

export const CloseTicketModal: React.FC<CloseTicketModalProps> = ({
  open,
  onOpenChange,
  onConfirmClose,
  isSubmitting = false,
}) => {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const t = closeModalTranslations[activeLang] || closeModalTranslations.en;

  const [reason, setReason] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setErrorMsg(t.requiredError);
      return;
    }
    setErrorMsg("");
    await onConfirmClose(trimmed);
    setReason("");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!isSubmitting) {
          setErrorMsg("");
          onOpenChange(val);
        }
      }}
    >
      <DialogContent className="sm:max-w-[460px] rounded-2xl p-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.desc}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.label} <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder={t.placeholder}
              disabled={isSubmitting}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
            />
            {errorMsg && (
              <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {errorMsg}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? t.submitting : t.submit}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};