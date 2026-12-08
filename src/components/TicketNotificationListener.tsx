import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  UserCheck,
  Lock,
  RefreshCw,
  X,
} from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLanguage } from "@/context/LanguageContext";
import {
  getNotificationsForUser,
  getUserNotifKey,
  isStaffRole,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  translateTicketSystemText,
  type TicketActivityNotification,
} from "@/utils/ticketActivityNotifications";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import { id as localeID, ja as localeJA, enUS as localeEN } from "date-fns/locale";

const listenerTranslations = {
  en: {
    panelTitle: "Ticket Confirmation Notifications",
    panelSubtitle: "Synced across User, Admin & Superadmin",
    markAllRead: "Mark as read",
    emptyState: "No ticket confirmation history yet.",
    confirmedBy: "Confirmed by:",
    logButton: "Confirmation Log",
    toastConfirmedBy: "confirmed by",
  },
  id: {
    panelTitle: "Notifikasi Konfirmasi Tiket",
    panelSubtitle: "Sinkron User, Admin & Superadmin",
    markAllRead: "Tandai dibaca",
    emptyState: "Belum ada riwayat konfirmasi tiket.",
    confirmedBy: "Dikonfirmasi oleh:",
    logButton: "Log Konfirmasi",
    toastConfirmedBy: "dikonfirmasi oleh",
  },
  ja: {
    panelTitle: "チケット確認通知",
    panelSubtitle: "ユーザー・管理者・スーパー管理者で同期",
    markAllRead: "既読にする",
    emptyState: "チケット確認の履歴はまだありません。",
    confirmedBy: "確認者:",
    logButton: "確認ログ",
    toastConfirmedBy: "確認者:",
  },
};

export function TicketNotificationListener() {
  const navigate = useNavigate();
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const t = listenerTranslations[activeLang] || listenerTranslations.en;

  const [items, setItems] = useState<TicketActivityNotification[]>([]);
  const [openPanel, setOpenPanel] = useState(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const userKey = getUserNotifKey(authUser);

  const syncNotifications = (showToastForNew = false) => {
    if (!authUser) return;
    const list = getNotificationsForUser(authUser);
    setItems(list);

    if (!initializedRef.current) {
      list.forEach((n) => seenIdsRef.current.add(n.id));
      initializedRef.current = true;
      return;
    }

    if (showToastForNew) {
      for (const n of list) {
        if (!seenIdsRef.current.has(n.id)) {
          seenIdsRef.current.add(n.id);
          const isSelf =
            n.actorId !== undefined &&
            authUser?.id !== undefined &&
            String(n.actorId) === String(authUser.id);
          if (!isSelf) {
            const localizedDetail = translateTicketSystemText(
              n.detailText,
              activeLang,
              n.actionType
            );
            notify.info(
              activeLang === "ja"
                ? `[${n.ticketNumber}] ${localizedDetail}（${t.toastConfirmedBy} ${n.actorName} / ${n.actorRole}）`
                : `[${n.ticketNumber}] ${localizedDetail} ${t.toastConfirmedBy} ${n.actorName} (${n.actorRole})`
            );
          }
        }
      }
    }
  };

  useEffect(() => {
    initializedRef.current = false;
    seenIdsRef.current.clear();
    syncNotifications(false);

    const onLocalEvent = () => syncNotifications(true);
    const onStorageEvent = (e: StorageEvent) => {
      if (!e.key || e.key === "ticket_activity_notifications_v1") {
        syncNotifications(true);
      }
    };
    const interval = setInterval(() => syncNotifications(true), 3000);

    window.addEventListener("ticket-activity-notified", onLocalEvent);
    window.addEventListener("storage", onStorageEvent);

    return () => {
      window.removeEventListener("ticket-activity-notified", onLocalEvent);
      window.removeEventListener("storage", onStorageEvent);
      clearInterval(interval);
    };
  }, [authUser?.id, authUser?.username, activeLang]);

  if (!authUser) return null;

  const unreadCount = items.filter(
    (n) => !(n.readBy || []).includes(userKey)
  ).length;

  const handleOpenItem = (item: TicketActivityNotification) => {
    markNotificationAsRead(item.id, authUser);
    syncNotifications(false);
    setOpenPanel(false);
    if (isStaffRole(authUser)) {
      navigate(`/tickets/detail/${item.ticketId}`);
    } else {
      navigate(`/portal/tickets/${item.ticketId}`);
    }
  };

  const getIcon = (type: TicketActivityNotification["actionType"]) => {
    if (type === "TAKE")
      return <UserCheck className="h-4 w-4 text-blue-600" />;
    if (type === "DONE")
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    if (type === "CLOSE") return <Lock className="h-4 w-4 text-rose-600" />;
    return <RefreshCw className="h-4 w-4 text-amber-600" />;
  };

  const formatNotifDate = (dateStr: string) => {
    const dateObj = new Date(dateStr);
    if (activeLang === "ja") {
      return format(dateObj, "MM月dd日 HH:mm", { locale: localeJA });
    }
    if (activeLang === "id") {
      return format(dateObj, "dd MMM HH:mm", { locale: localeID });
    }
    return format(dateObj, "MMM dd, HH:mm", { locale: localeEN });
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end">
      {openPanel && (
        <div className="mb-2.5 w-[calc(100vw-1.5rem)] max-w-sm sm:w-96 max-h-[65vh] sm:max-h-[420px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {t.panelTitle}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                {t.panelSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    markAllNotificationsAsRead(authUser);
                    syncNotifications(false);
                  }}
                  className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  {t.markAllRead}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenPanel(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px]">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {t.emptyState}
              </div>
            ) : (
              items.map((item) => {
                const isUnread = !(item.readBy || []).includes(userKey);
                const localizedDetail = translateTicketSystemText(
                  item.detailText,
                  activeLang,
                  item.actionType
                );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={`w-full text-left px-3.5 py-2.5 sm:px-4 sm:py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-start gap-2.5 sm:gap-3 cursor-pointer ${
                      isUnread ? "bg-blue-50/50 dark:bg-blue-950/20" : ""
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {getIcon(item.actionType)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                          {item.ticketNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatNotifDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug break-words">
                        {localizedDetail}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t.confirmedBy}{" "}
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {item.actorName} ({item.actorRole})
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpenPanel((prev) => !prev)}
        title={t.panelTitle}
        className="relative flex items-center gap-1.5 sm:gap-2 rounded-full bg-slate-900 dark:bg-blue-600 text-white px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-lg hover:opacity-95 transition cursor-pointer"
      >
        <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
        <span className="text-[11px] sm:text-xs font-semibold">
          {t.logButton}
        </span>
        {unreadCount > 0 && (
          <span className="inline-flex items-center justify-center min-w-[18px] sm:min-w-[20px] h-4 sm:h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}