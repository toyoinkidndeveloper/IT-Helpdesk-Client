import React, { useEffect, useState } from "react";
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
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function NotificationDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((n) => !n.isRead).length);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllAsRead = async () => {
    try {
      await markAsRead("all");
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read", error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      try {
        await markAsRead(notification.id);
        setNotifications(
          notifications.map((n) =>
            n.id === notification.id ? { ...n, isRead: true } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.error("Failed to mark as read", error);
      }
    }
    setIsOpen(false);
    if (notification.link) {
      navigate(notification.link);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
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
                    onKeyDown={(e) => e.key === "Enter" && handleMarkAllAsRead()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-500 transition-colors cursor-pointer select-none"
                  >
                    <Check className="h-3 w-3" />
                    Mark all read
                  </span>
                </div>
              )}

              {/* DAFTAR NOTIFIKASI */}
              <div className="max-h-[280px] overflow-y-auto pb-4">
                {notifications.length === 0 ? (
                  <div className="py-5 text-center flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      You&apos;re all caught up!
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
                        className="group flex flex-col items-start py-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                      >
                        <div className="flex w-full items-start justify-between gap-2">
                          <span
                            className={`text-[13px] font-bold leading-snug ${
                              !notification.isRead
                                ? "text-slate-800 dark:text-slate-100"
                                : "text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {notification.title}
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
                          {notification.message}
                        </p>

                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 mt-1.5">
                          {formatDistanceToNow(
                            new Date(notification.createdAt),
                            {
                              addSuffix: true,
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
                OK
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}