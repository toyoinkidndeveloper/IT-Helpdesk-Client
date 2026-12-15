import React, { useEffect, useState, useCallback } from "react";
import { Bell, Check, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  getNotifications,
  markAsRead,
  Notification,
} from "@/services/api/notifications";
import { fetchWithAuth, BASE_URL } from "@/services/api/client";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  isStaffRole,
  translateTicketSystemText,
  translateActorRole,
  type SupportedNotifLang,
} from "@/utils/ticketActivityNotifications";
import { useLanguage } from "@/context/LanguageContext";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { enUS, id as idLocale, ja as jaLocale } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

const dropdownTranslations = {
  en: {
    markAllRead: "Mark all read",
    allCaughtUp: "You're all caught up!",
    ok: "OK",
  },
  id: {
    markAllRead: "Tandai semua dibaca",
    allCaughtUp: "Semua notifikasi sudah dibaca!",
    ok: "OK",
  },
  ja: {
    markAllRead: "すべて既読にする",
    allCaughtUp: "未読の通知はありません",
    ok: "OK",
  },
};

function translateStatusToken(
  rawStatus: string,
  lang: SupportedNotifLang
): string {
  const clean = String(rawStatus || "")
    .trim()
    .replace(/\.$/, "")
    .replace(/_/g, " ")
    .toUpperCase();

  if (clean === "OPEN") {
    if (lang === "ja") return "未対応 (OPEN)";
    if (lang === "id") return "BELUM DIPROSES (OPEN)";
    return "OPEN";
  }
  if (clean === "IN PROGRESS" || clean === "PENDING") {
    if (lang === "ja") return "進行中 (IN PROGRESS)";
    if (lang === "id") return "DALAM PROSES (IN PROGRESS)";
    return "IN PROGRESS";
  }
  if (clean === "WAITING FOR USER") {
    if (lang === "ja") return "ユーザー返信待ち (WAITING FOR USER)";
    if (lang === "id") return "MENUNGGU PENGGUNA (WAITING FOR USER)";
    return "WAITING FOR USER";
  }
  if (clean === "RESOLVED" || clean === "DONE") {
    if (lang === "ja") return "解決済み (RESOLVED)";
    if (lang === "id") return "SELESAI (RESOLVED)";
    return "RESOLVED";
  }
  if (clean === "CLOSED") {
    if (lang === "ja") return "完了 (CLOSED)";
    if (lang === "id") return "DITUTUP (CLOSED)";
    return "CLOSED";
  }
  if (clean === "CANCELLED" || clean === "CANCELED") {
    if (lang === "ja") return "キャンセル済み (CANCELLED)";
    if (lang === "id") return "DIBATALKAN (CANCELLED)";
    return "CANCELLED";
  }
  return rawStatus.trim();
}

function formatNotificationTitle(
  rawTitle: string,
  lang: SupportedNotifLang
): string {
  const trimmed = String(rawTitle || "").trim();
  if (!trimmed) return "";

  const bracketMatch = trimmed.match(/^(\[[^\]]+\]\s*)?(.+)$/);
  const prefix = bracketMatch?.[1] || "";
  const body = (bracketMatch?.[2] || trimmed).trim();

  // 1. "[TKT-...] Status: RESOLVED"
  const statusTitleMatch = body.match(/^Status:\s*(.+)$/i);
  if (statusTitleMatch) {
    const statusLabel = translateStatusToken(statusTitleMatch[1], lang);
    if (lang === "ja") return `${prefix}ステータス: ${statusLabel}`;
    if (lang === "id") return `${prefix}Status: ${statusLabel}`;
    return `${prefix}Status: ${statusLabel}`;
  }

  // 2. "[TKT-...] Ticket Taken"
  if (/^(?:Ticket Taken|Tiket Diambil)$/i.test(body)) {
    if (lang === "ja") return `${prefix}チケット担当開始`;
    if (lang === "id") return `${prefix}Tiket Diambil`;
    return `${prefix}Ticket Taken`;
  }

  // 3. "[TKT-...] New Ticket"
  if (/^(?:New Ticket|Tiket Baru)$/i.test(body)) {
    if (lang === "ja") return `${prefix}新規チケット`;
    if (lang === "id") return `${prefix}Tiket Baru`;
    return `${prefix}New Ticket`;
  }

  // 4. "[TKT-...] New Comment"
  if (/^(?:New Comment|Komentar Baru)$/i.test(body)) {
    if (lang === "ja") return `${prefix}新しいコメント`;
    if (lang === "id") return `${prefix}Komentar Baru`;
    return `${prefix}New Comment`;
  }

  return `${prefix}${translateTicketSystemText(body, lang)}`;
}

function formatNotificationMessage(
  rawMessage: string,
  lang: SupportedNotifLang
): string {
  const trimmed = String(rawMessage || "").trim();
  if (!trimmed) return "";

  // 1. "Tiket diambil (Take) oleh Admin (Admin)" / "Ticket taken by Admin (Admin)"
  const takeMatch = trimmed.match(
    /^(?:Tiket diambil(?:\s*\(Take\))?|Ticket taken(?:\s*\(Take\))?)\s+(?:oleh|by)\s+(.+?)\s*\(([^)]+)\)\.?$/i
  );
  if (takeMatch) {
    const actorName = takeMatch[1].trim();
    const actorRole = translateActorRole(takeMatch[2], lang);
    if (lang === "ja") {
      return `${actorName} (${actorRole}) がチケットを担当 (Take) しました`;
    }
    if (lang === "en") {
      return `Ticket taken by ${actorName} (${actorRole})`;
    }
    return `Tiket diambil (Take) oleh ${actorName} (${actorRole})`;
  }

  // 2. "Status tiket diperbarui menjadi RESOLVED oleh Admin (Admin)"
  const statusUpdateMatch = trimmed.match(
    /^(?:Status tiket diperbarui menjadi|Ticket status updated to)\s+(.+?)\s+(?:oleh|by)\s+(.+?)\s*\(([^)]+)\)\.?$/i
  );
  if (statusUpdateMatch) {
    const statusText = translateStatusToken(statusUpdateMatch[1], lang);
    const actorName = statusUpdateMatch[2].trim();
    const actorRole = translateActorRole(statusUpdateMatch[3], lang);
    if (lang === "ja") {
      return `${actorName} (${actorRole}) によってステータスが ${statusText} に更新されました`;
    }
    if (lang === "en") {
      return `Ticket status updated to ${statusText} by ${actorName} (${actorRole})`;
    }
    return `Status tiket diperbarui menjadi ${statusText} oleh ${actorName} (${actorRole})`;
  }

  // 3. Pola aktivitas lain (komentar baru, tiket dibuat, dll.)
  return translateTicketSystemText(trimmed, lang);
}

export default function NotificationDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [navigatingId, setNavigatingId] = useState<number | null>(null);

  const navigate = useNavigate();
  const { language } = useLanguage();
  const activeLang = (language || "en") as SupportedNotifLang;
  const lang = dropdownTranslations[activeLang] || dropdownTranslations.en;
  const dateLocale =
    activeLang === "ja" ? jaLocale : activeLang === "id" ? idLocale : enUS;

  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await getNotifications();
      const list = Array.isArray(data) ? data : [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.isRead).length);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const handleRealtimeSync = () => fetchNotifications();
    window.addEventListener("ticket-activity-notified", handleRealtimeSync);
    const interval = setInterval(fetchNotifications, 15000);
    return () => {
      window.removeEventListener(
        "ticket-activity-notified",
        handleRealtimeSync
      );
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  const buildTicketRoute = (ticketId: string | number) => {
    return isStaffRole(authUser)
      ? `/tickets/detail/${ticketId}`
      : `/portal/tickets/${ticketId}`;
  };

  const resolveNotificationDestination = async (
    notification: Notification
  ): Promise<string | null> => {
    // 1. Cek jika ID tiket tersedia langsung di objek notifikasi
    const directId =
      (notification as any).ticketId ?? (notification as any).ticket_id;
    if (
      directId !== undefined &&
      directId !== null &&
      String(directId).trim() !== ""
    ) {
      return buildTicketRoute(directId);
    }

    // 2. Ekstrak ID numerik dari link
    const rawLink = String(notification.link || "").trim();
    const ticketIdMatch = rawLink.match(
      /(?:\/portal\/tickets\/|\/tickets\/detail\/|\/tickets\/)(\d+)/i
    );
    if (ticketIdMatch?.[1]) {
      return buildTicketRoute(ticketIdMatch[1]);
    }

    // 3. Fallback: Ekstrak nomor tiket dari judul/pesan dan cari ID tiketnya
    const combinedText = `${notification.title || ""} ${
      notification.message || ""
    }`;
    const ticketNumMatch = combinedText.match(/\b(TKT-[A-Z0-9-]+)\b/i);
    if (ticketNumMatch?.[1]) {
      const ticketNumber = ticketNumMatch[1].toUpperCase();
      try {
        const res = await fetchWithAuth(
          `${BASE_URL}/tickets?search=${encodeURIComponent(
            ticketNumber
          )}&limit=10`
        );
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json)
            ? json
            : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.tickets)
            ? json.tickets
            : [];
          const matched = list.find(
            (t: any) =>
              String(t.ticketNumber || t.ticket_number || "").toUpperCase() ===
              ticketNumber
          );
          if (matched?.id) {
            return buildTicketRoute(matched.id);
          }
        }
      } catch (err) {
        console.error("Failed to resolve ticket ID from number:", err);
      }
    }

    // 4. Jika link mengarah ke halaman internal lain yang valid
    if (rawLink.startsWith("/")) {
      return rawLink;
    }

    return null;
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAsRead("all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read", error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (navigatingId === notification.id) return;
    setNavigatingId(notification.id);
    try {
      if (!notification.isRead) {
        await markAsRead(notification.id).catch((error) => {
          console.error("Failed to mark as read", error);
        });
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, isRead: true } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      const targetRoute = await resolveNotificationDestination(notification);
      setIsOpen(false);
      if (targetRoute) {
        navigate(targetRoute);
      }
    } finally {
      setNavigatingId(null);
    }
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          fetchNotifications();
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative cursor-pointer">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] rounded-full"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="custom-notch-popover w-[calc(100vw-2rem)] sm:w-[330px] !p-0 !pt-8 !bg-transparent !border-0 !shadow-none !ring-0 !outline-none !overflow-visible"
      >
        <div
          style={{ filter: "drop-shadow(0 12px 28px rgba(15, 23, 42, 0.14))" }}
          className="relative"
        >
          {/* TONJOLAN LINGKARAN ATAS */}
          <div
            aria-hidden="true"
            className="absolute -top-[30px] left-1/2 -translate-x-1/2 w-[68px] h-[68px] rounded-full bg-[#f8f7f8] dark:bg-slate-900 pointer-events-none"
          />

          {/* BADAN KARTU UTAMA */}
          <div className="relative z-10 rounded-[28px] bg-[#f8f7f8] dark:bg-slate-900">
            {/* IKON LONCENG PINK DI TENGAH NOTCH */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none">
              <Bell
                className="h-7 w-7 text-[#f49bb4] fill-[#f49bb4]"
                strokeWidth={2}
              />
            </div>

            <div className="pt-7 px-5">
              {unreadCount > 0 && (
                <div className="flex justify-end pb-1">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={handleMarkAllAsRead}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleMarkAllAsRead()
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-500 transition-colors cursor-pointer select-none"
                  >
                    <Check className="h-3 w-3" />
                    {lang.markAllRead}
                  </span>
                </div>
              )}

              {/* DAFTAR NOTIFIKASI */}
              <div className="max-h-[280px] overflow-y-auto pb-4">
                {notifications.length === 0 ? (
                  <div className="py-5 text-center flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {lang.allCaughtUp}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-slate-200/70 dark:divide-slate-800">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleNotificationClick(notification)}
                        onKeyDown={(e) =>
                          e.key === "Enter" &&
                          handleNotificationClick(notification)
                        }
                        className={`group flex flex-col items-start py-3 px-2 -mx-2 rounded-xl text-left transition-all hover:bg-slate-200/50 dark:hover:bg-slate-800/60 cursor-pointer ${
                          navigatingId === notification.id ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex w-full items-start justify-between gap-2">
                          <span
                            className={`text-[13px] font-bold leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${
                              !notification.isRead
                                ? "text-slate-800 dark:text-slate-100"
                                : "text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {formatNotificationTitle(
                              notification.title,
                              activeLang
                            )}
                          </span>
                          {!notification.isRead && (
                            <span className="w-2 h-2 rounded-full bg-[#f49bb4] shrink-0 mt-1.5" />
                          )}
                        </div>

                        <p
                          className={`text-xs line-clamp-2 mt-1 leading-relaxed ${
                            !notification.isRead
                              ? "text-slate-600 dark:text-slate-300"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {formatNotificationMessage(
                            notification.message,
                            activeLang
                          )}
                        </p>

                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 mt-1.5">
                          {formatDistanceToNow(
                            new Date(notification.createdAt),
                            {
                              addSuffix: true,
                              locale: dateLocale,
                            }
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* GARIS PEMISAH HORIZONTAL & TOMBOL OK */}
            <div className="border-t border-slate-200/80 dark:border-slate-800">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setIsOpen(false)}
                onKeyDown={(e) => e.key === "Enter" && setIsOpen(false)}
                className="w-full py-3.5 text-center text-sm font-semibold tracking-wider text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded-b-[28px] transition-colors cursor-pointer select-none"
              >
                {lang.ok}
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}