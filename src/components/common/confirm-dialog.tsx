import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { ShieldAlert, Trash2 } from "lucide-react";

export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  yesText,
  noText,
  onYes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  yesText: string;
  noText: string;
  onYes: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[440px] p-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)]"
      >
        {/* HEADER BAR BIRU KORPORAT (PATEN LIGHT & DARK MODE) */}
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
              {title}
            </DialogTitle>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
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
              {description}
            </DialogDescription>
          </div>

          {/* TOMBOL AKSI BIRU & PUTIH PROFESIONAL */}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onYes}
              style={{ color: "#ffffff" }}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 font-semibold text-xs sm:text-[13px] shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{yesText}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full py-2 px-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium text-xs sm:text-[13px] border border-slate-200/80 dark:border-slate-800 transition-colors cursor-pointer"
            >
              {noText}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}