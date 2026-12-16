import { toast } from "sonner";
import React from "react";
import { CheckCircle, Info, AlertTriangle, XCircle } from "lucide-react";

export { toast };
export default toast;

type Lang = "en" | "id" | "ja";

export function getActiveLanguage(): Lang {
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
    patterns: [
      /^login\s*(gagal|failed)\.?$/i,
      /^authentication failed\.?$/i,
      /^autentikasi gagal\.?$/i,
    ],
    translations: {
      en: "Login failed",
      id: "Login gagal",
      ja: "ログインに失敗しました",
    },
  },
  {
    patterns: [
      /^username\s*(atau|\/|or)\s*(password|kata sandi)\s*salah\.?$/i,
      /^invalid\s*(username\s*or\s*)?password\.?$/i,
      /^invalid credentials\.?$/i,
      /^kredensial tidak valid\.?$/i,
      /^(password|kata sandi)\s*salah\.?$/i,
      /^wrong password\.?$/i,
    ],
    translations: {
      en: "Invalid username or password",
      id: "Username atau kata sandi salah",
      ja: "ユーザー名またはパスワードが正しくありません",
    },
  },
  {
    patterns: [
      /^(user|pengguna|akun)\s*tidak ditemukan\.?$/i,
      /^(user|account)\s*not found\.?$/i,
    ],
    translations: {
      en: "User account not found",
      id: "Akun pengguna tidak ditemukan",
      ja: "ユーザーが見つかりません",
    },
  },
  {
    patterns: [
      /^akun\s*(tidak aktif|dinonaktifkan)\.?$/i,
      /^account\s*(is\s*)?(inactive|disabled)\.?$/i,
    ],
    translations: {
      en: "Account is inactive",
      id: "Akun tidak aktif",
      ja: "アカウントが無効になっています",
    },
  },
  {
    patterns: [
      /^logout\s*(gagal|failed)\.?$/i,
      /^gagal keluar akun\.?$/i,
    ],
    translations: {
      en: "Logout failed",
      id: "Gagal keluar akun",
      ja: "ログアウトに失敗しました",
    },
  },
  {
    patterns: [
      /^(password|kata sandi)\s*berhasil diubah/i,
      /^password changed/i,
    ],
    translations: {
      en: "Password changed successfully. Please log in again.",
      id: "Kata sandi berhasil diubah. Silakan masuk kembali.",
      ja: "パスワードが変更されました。再度ログインしてください。",
    },
  },
  {
    patterns: [
      /^(password|kata sandi)\s*(lama|saat ini)\s*salah\.?$/i,
      /^(old|current)\s*password\s*(is\s*)?incorrect\.?$/i,
    ],
    translations: {
      en: "Current password is incorrect",
      id: "Kata sandi saat ini salah",
      ja: "現在のパスワードが正しくありません",
    },
  },
  {
    patterns: [
      /^change password failed\.?$/i,
      /^gagal mengubah\s*(password|kata sandi)\.?$/i,
    ],
    translations: {
      en: "Failed to change password",
      id: "Gagal mengubah kata sandi",
      ja: "パスワードの変更に失敗しました",
    },
  },
  {
    patterns: [
      /^terjadi kesalahan pada server\.?$/i,
      /^(internal\s*)?server error\.?$/i,
      /^kesalahan (pada )?server\.?$/i,
      /^http\s*50[0-4]\b/i,
    ],
    translations: {
      en: "Server error occurred",
      id: "Terjadi kesalahan pada server",
      ja: "サーバーエラーが発生しました",
    },
  },
  {
    patterns: [
      /^session expired/i,
      /^sesi (telah )?berakhir/i,
      /^token expired/i,
      /^token kedaluwarsa/i,
    ],
    translations: {
      en: "Session expired. Please log in again.",
      id: "Sesi telah berakhir. Silakan masuk kembali.",
      ja: "セッションの有効期限が切れました。再度ログインしてください。",
    },
  },
  {
    patterns: [
      /^failed to refresh token\.?$/i,
      /^gagal memperbarui token\.?$/i,
      /^invalid token\.?$/i,
      /^token tidak valid\.?$/i,
    ],
    translations: {
      en: "Invalid or expired session token",
      id: "Token sesi tidak valid atau kedaluwarsa",
      ja: "セッショントークンが無効または期限切れです",
    },
  },
  {
    patterns: [
      /^network error\.?$/i,
      /^failed to fetch\.?$/i,
      /^kesalahan jaringan\.?$/i,
      /^network request failed\.?$/i,
      /^koneksi (ke server )?gagal\.?$/i,
    ],
    translations: {
      en: "Network error. Unable to connect to server.",
      id: "Kesalahan jaringan. Tidak dapat terhubung ke server.",
      ja: "ネットワークエラーが発生しました。サーバーに接続できません。",
    },
  },
  {
    patterns: [
      /^unauthorized\.?$/i,
      /^forbidden\.?$/i,
      /^access denied\.?$/i,
      /^akses ditolak\.?$/i,
      /^tidak memiliki akses\.?$/i,
      /^http\s*40[13]\b/i,
    ],
    translations: {
      en: "Access denied. You do not have permission.",
      id: "Akses ditolak. Anda tidak memiliki izin.",
      ja: "アクセスが拒否されました。権限がありません。",
    },
  },
  {
    patterns: [
      /^data tidak ditemukan\.?$/i,
      /^not found\.?$/i,
      /^http\s*404\b/i,
    ],
    translations: {
      en: "Data not found",
      id: "Data tidak ditemukan",
      ja: "データが見つかりません",
    },
  },
  {
    patterns: [
      /^validation failed\.?$/i,
      /^validasi gagal\.?$/i,
      /^data tidak valid\.?$/i,
      /^invalid input\.?$/i,
      /^bad request\.?$/i,
      /^http\s*400\b/i,
    ],
    translations: {
      en: "Invalid input data",
      id: "Data yang dimasukkan tidak valid",
      ja: "入力データが無効です",
    },
  },
  {
    patterns: [
      /^(username|email)\s*(sudah digunakan|already exists|already in use)\.?$/i,
    ],
    translations: {
      en: "Username or email is already in use",
      id: "Username atau email sudah digunakan",
      ja: "ユーザー名またはメールアドレスは既に使用されています",
    },
  },
  {
    patterns: [
      /^too many (requests|attempts)\.?$/i,
      /^terlalu banyak percobaan\.?$/i,
    ],
    translations: {
      en: "Too many attempts. Please try again later.",
      id: "Terlalu banyak percobaan. Silakan coba lagi nanti.",
      ja: "試行回数が多すぎます。しばらくしてからもう一度お試しください。",
    },
  },
];

export function translateToastText(raw?: string): string {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";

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
          "x"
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