import { toast } from "sonner";
import React from "react";
import { CheckCircle, Info, AlertTriangle, XCircle } from "lucide-react";

export { toast };
export default toast;

type Lang = "en" | "id" | "ja";

function getActiveLanguage(): Lang {
  try {
    const saved = localStorage.getItem("dms-qa-language");
    if (saved === "en" || saved === "id" || saved === "ja") {
      return saved;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return "id";
}

const toastTitles: Record<
  Lang,
  { success: string; info: string; warning: string; error: string }
> = {
  en: {
    success: "Success",
    info: "Information",
    warning: "Warning",
    error: "Error",
  },
  id: {
    success: "Berhasil",
    info: "Informasi",
    warning: "Peringatan",
    error: "Gagal",
  },
  ja: {
    success: "成功",
    info: "お知らせ",
    warning: "警告",
    error: "エラー",
  },
};

const commonMessageMap: Array<{
  patterns: RegExp[];
  translations: Record<Lang, string>;
}> = [
  {
    patterns: [/^login\s*(berhasil|successful|sukses)\.?$/i],
    translations: {
      en: "Login successful",
      id: "Login berhasil",
      ja: "ログインに成功しました",
    },
  },
  {
    patterns: [
      /^logout\s*(berhasil|successful|sukses)\.?$/i,
      /^logged out successfully\.?$/i,
      /^berhasil keluar akun\.?$/i,
    ],
    translations: {
      en: "Logged out successfully",
      id: "Berhasil keluar akun",
      ja: "ログアウトに成功しました",
    },
  },
  {
    patterns: [/^login\s*(gagal|failed)\.?$/i, /^authentication failed\.?$/i],
    translations: {
      en: "Login failed",
      id: "Login gagal",
      ja: "ログインに失敗しました",
    },
  },
  {
    patterns: [/^logout\s*(gagal|failed)\.?$/i],
    translations: {
      en: "Logout failed",
      id: "Gagal keluar akun",
      ja: "ログアウトに失敗しました",
    },
  },
  {
    patterns: [/^password berhasil diubah/i, /^password changed/i],
    translations: {
      en: "Password changed successfully. Please log in again.",
      id: "Kata sandi berhasil diubah. Silakan masuk kembali.",
      ja: "パスワードが変更されました。再度ログインしてください。",
    },
  },
  {
    patterns: [/^change password failed\.?$/i, /^gagal mengubah password\.?$/i],
    translations: {
      en: "Failed to change password",
      id: "Gagal mengubah kata sandi",
      ja: "パスワードの変更に失敗しました",
    },
  },
];

export function translateToastText(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const lang = getActiveLanguage();
  for (const entry of commonMessageMap) {
    if (entry.patterns.some((rx) => rx.test(trimmed))) {
      return entry.translations[lang];
    }
  }
  return trimmed;
}

type ToastVariant = "success" | "info" | "warning" | "error";

const variantStyles: Record<
  ToastVariant,
  {
    Icon: React.ComponentType<{ className?: string }>;
    iconBadgeClass: string;
  }
> = {
  success: {
    Icon: CheckCircle,
    iconBadgeClass:
      "bg-emerald-500/20 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300",
  },
  info: {
    Icon: Info,
    iconBadgeClass:
      "bg-sky-500/20 text-sky-700 dark:bg-sky-400/20 dark:text-sky-300",
  },
  warning: {
    Icon: AlertTriangle,
    iconBadgeClass:
      "bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300",
  },
  error: {
    Icon: XCircle,
    iconBadgeClass:
      "bg-rose-500/20 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300",
  },
};

// Mencegah notifikasi identik muncul ganda dalam rentang waktu singkat
const recentToastTimestamps = new Map<string, number>();
const DEDUPE_WINDOW_MS = 1500;

function renderPillToast(
  variant: ToastVariant,
  message: string,
  description?: string,
  opts?: Parameters<typeof toast.custom>[1]
) {
  const lang = getActiveLanguage();
  const title = toastTitles[lang][variant];
  const translatedMsg = translateToastText(message);
  const translatedDesc = description
    ? translateToastText(description)
    : undefined;

  const dedupeKey = `${variant}:${translatedMsg}:${translatedDesc || ""}`;
  const now = Date.now();
  const lastShown = recentToastTimestamps.get(dedupeKey);
  if (lastShown && now - lastShown < DEDUPE_WINDOW_MS) {
    return dedupeKey;
  }
  recentToastTimestamps.set(dedupeKey, now);

  const { Icon, iconBadgeClass } = variantStyles[variant];

  return toast.custom(
    (t) =>
      React.createElement(
        "div",
        {
          className:
            "flex items-center gap-3 min-w-[270px] max-w-[380px] bg-transparent border-none shadow-none p-0",
        },
        React.createElement(
          "div",
          {
            className: `h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${iconBadgeClass}`,
          },
          React.createElement(Icon, {
            className: "h-5 w-5",
          })
        ),
        React.createElement(
          "div",
          { className: "flex-grow min-w-0 leading-snug" },
          React.createElement(
            "div",
            {
              className:
                "font-bold text-sm text-[#0c4a6e] dark:text-[#f0f9ff] truncate",
            },
            title
          ),
          React.createElement(
            "div",
            {
              className:
                "font-medium text-xs text-[#0369a1] dark:text-[#bae6fd] break-words",
            },
            translatedMsg
          ),
          translatedDesc &&
            React.createElement(
              "div",
              {
                className:
                  "text-[11px] text-[#0284c7] dark:text-[#7dd3fc] mt-0.5 break-words",
              },
              translatedDesc
            )
        ),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => toast.dismiss(t),
            "aria-label": "Close notification",
            className:
              "ml-1 h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold text-[#0b4a68] dark:text-[#e0f2fe] hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer shrink-0",
          },
          "X"
        )
      ),
    {
      id: dedupeKey,
      ...opts,
    }
  );
}

export const notify = {
  success: (
    message: string,
    description?: string,
    opts?: Parameters<typeof toast.custom>[1]
  ) => renderPillToast("success", message, description, opts),
  information: (
    message: string,
    description?: string,
    opts?: Parameters<typeof toast.custom>[1]
  ) => renderPillToast("info", message, description, opts),
  info: (
    message: string,
    description?: string,
    opts?: Parameters<typeof toast.custom>[1]
  ) => renderPillToast("info", message, description, opts),
  warning: (
    message: string,
    description?: string,
    opts?: Parameters<typeof toast.custom>[1]
  ) => renderPillToast("warning", message, description, opts),
  error: (
    message: string,
    description?: string,
    opts?: Parameters<typeof toast.custom>[1]
  ) => renderPillToast("error", message, description, opts),
};