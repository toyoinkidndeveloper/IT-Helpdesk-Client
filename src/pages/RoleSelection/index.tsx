import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import {
  Shield,
  User,
  ArrowRight,
  Settings,
  Sun,
  Moon,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import type { RootState } from "@/store";
import { asyncLogout } from "@/store/authUser/action";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { getTickets, type Ticket } from "@/services/api/tickets";
import { PopoverProfile } from "@/components/layout/layout";
import * as toastModule from "@/lib/toast";
import { format } from "date-fns";

const notify =
  (toastModule as any).notify ||
  (toastModule as any).toast ||
  (toastModule as any).default || {
    success: (msg: string) => console.log("SUCCESS:", msg),
    error: (msg: string) => console.error("ERROR:", msg),
  };

function FlagIcon({ lang }: { lang: "id" | "en" | "ja" }) {
  if (lang === "id") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
      >
        <rect width="24" height="12" y="0" fill="#EF4444" />
        <rect width="24" height="12" y="12" fill="#FFFFFF" />
      </svg>
    );
  }
  if (lang === "ja") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
      >
        <rect width="24" height="24" fill="#FFFFFF" />
        <circle cx="12" cy="12" r="5.5" fill="#EF4444" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
    >
      <rect width="24" height="24" fill="#1E3A8A" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#DC2626" strokeWidth="2" />
      <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M12 0V24M0 12H24" stroke="#DC2626" strokeWidth="3.5" />
    </svg>
  );
}

const roleSelectionTranslations = {
  en: {
    welcome: "Welcome back",
    subtitle: "Please select the workspace you want to access",
    adminTitle: "Administration",
    adminDesc:
      "Access the Content Management System (CMS) to manage tickets, users, roles, departments, and system settings.",
    enterCms: "Enter CMS",
    portalTitle: "User Portal",
    portalDesc:
      "Access the standard user workspace to view your personal tickets, submit new requests, and interact with the helpdesk.",
    enterPortal: "Enter Portal",
    signOut: "Sign Out",
    loggedOut: "Logged out successfully",
    incomingTickets: "Incoming Tickets",
    markAsRead: "Mark all read",
    noIncomingTickets: "No incoming tickets right now.",
    byRequester: "By",
    viewAllTickets: "View All Tickets",
    ok: "OK",
  },
  id: {
    welcome: "Selamat datang kembali",
    subtitle: "Silakan pilih ruang kerja yang ingin Anda akses",
    adminTitle: "Administrasi",
    adminDesc:
      "Akses Content Management System (CMS) untuk mengelola tiket, pengguna, peran, departemen, dan pengaturan sistem.",
    enterCms: "Masuk CMS",
    portalTitle: "Portal Pengguna",
    portalDesc:
      "Akses ruang kerja pengguna standar untuk melihat tiket pribadi Anda, kirim permintaan baru, dan berinteraksi dengan helpdesk.",
    enterPortal: "Masuk Portal",
    signOut: "Keluar",
    loggedOut: "Berhasil keluar akun",
    incomingTickets: "Tiket Masuk",
    markAsRead: "Tandai dibaca",
    noIncomingTickets: "Tidak ada tiket masuk saat ini.",
    byRequester: "Oleh",
    viewAllTickets: "Lihat Semua Tiket",
    ok: "OK",
  },
  ja: {
    welcome: "おかえりなさい",
    subtitle: "アクセスするワークスペースを選択してください",
    adminTitle: "管理画面",
    adminDesc:
      "チケット、ユーザー、ロール、部門、およびシステム設定を管理するためにコンテンツ管理システム (CMS) にアクセスします。",
    enterCms: "CMSに入る",
    portalTitle: "ユーザーポータル",
    portalDesc:
      "標準ユーザーワークスペースにアクセスして、個人のチケットを表示し、新しいリクエストを送信し、ヘルプデスクとやり取りします。",
    enterPortal: "ポータルに入る",
    signOut: "サインアウト",
    loggedOut: "ログアウトに成功しました",
    incomingTickets: "新着チケット",
    markAsRead: "すべて既読にする",
    noIncomingTickets: "現在新しいチケットはありません。",
    byRequester: "申請者:",
    viewAllTickets: "すべてのチケットを見る",
    ok: "OK",
  },
};

function formatSafeTicketDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, "dd MMM HH:mm");
}

export default function RoleSelection() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state: RootState) => state.authUser?.user);
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const currentLang = (language || "en") as "en" | "id" | "ja";
  const t =
    roleSelectionTranslations[currentLang] || roleSelectionTranslations.en;

  const readStorageKey = `helpdesk_read_tickets_${
    user?.id || user?.username || "superadmin"
  }`;

  const [notifOpen, setNotifOpen] = useState(false);
  const [incomingTickets, setIncomingTickets] = useState<Ticket[]>([]);
  const [readTicketIds, setReadTicketIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(readStorageKey) || "[]");
    } catch {
      return [];
    }
  });

  const syncIncomingTickets = useCallback(async () => {
    try {
      const allTickets = await getTickets();
      const activeIncoming = (Array.isArray(allTickets) ? allTickets : [])
        .filter((item) => {
          const st = String(item?.status || "")
            .toUpperCase()
            .replace(/_/g, " ");
          return [
            "OPEN",
            "PENDING",
            "IN PROGRESS",
            "WAITING FOR USER",
          ].includes(st);
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        );
      setIncomingTickets(activeIncoming);
    } catch (error) {
      console.error("Failed to sync ticket notifications:", error);
    }
  }, []);

  useEffect(() => {
    syncIncomingTickets();
    const interval = setInterval(syncIncomingTickets, 30000);
    return () => clearInterval(interval);
  }, [syncIncomingTickets]);

  const unreadTickets = incomingTickets.filter(
    (item) => !readTicketIds.includes(String(item.id || item.ticketNumber))
  );
  const unreadCount = unreadTickets.length;

  const markTicketAsRead = (ticket: Ticket) => {
    const key = String(ticket.id || ticket.ticketNumber);
    if (!readTicketIds.includes(key)) {
      const updated = [...readTicketIds, key];
      setReadTicketIds(updated);
      localStorage.setItem(readStorageKey, JSON.stringify(updated));
    }
    setNotifOpen(false);
    sessionStorage.setItem("superadmin_workspace", "admin");
    navigate(`/tickets/detail/${ticket.id}`);
  };

  const markAllAsRead = () => {
    const allKeys = Array.from(
      new Set([
        ...readTicketIds,
        ...incomingTickets.map((item) => String(item.id || item.ticketNumber)),
      ])
    );
    setReadTicketIds(allKeys);
    localStorage.setItem(readStorageKey, JSON.stringify(allKeys));
  };

  const languageOptions: { code: "id" | "en" | "ja"; label: string }[] = [
    { code: "id", label: "Bahasa Indonesia" },
    { code: "en", label: "English" },
    { code: "ja", label: "日本語" },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 15,
      },
    },
  };

  const handleEnterAdmin = () => {
    sessionStorage.setItem("superadmin_workspace", "admin");
    navigate("/dashboard");
  };

  const handleEnterPortal = () => {
    sessionStorage.setItem("superadmin_workspace", "portal");
    navigate("/portal");
  };

  const handleSignOut = async () => {
    try {
      sessionStorage.removeItem("superadmin_workspace");
      localStorage.removeItem("dms-qa-name");
      localStorage.removeItem("dms-qa-email");
      await dispatch(asyncLogout());
      notify.success(t.loggedOut);
      navigate("/login", { replace: true });
    } catch (err: any) {
      notify.error(err?.message || "Logout failed");
    }
  };

  const displayUsername =
    typeof user?.username === "string" && user.username.trim()
      ? user.username
      : typeof (user as any)?.fullName === "string" &&
        (user as any).fullName.trim()
      ? (user as any).fullName
      : "superadmin";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      {/* Top Right Header Bar */}
      <header className="relative z-30 w-full px-4 sm:px-8 h-16 flex items-center justify-end">
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Theme Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-2xs"
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
          >
            {theme === "dark" ? (
              <Moon className="h-4 w-4 text-blue-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500 fill-amber-400" />
            )}
          </Button>

          {/* Language Switcher */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-full border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-2xs"
                title="Switch Language"
              >
                <FlagIcon lang={currentLang} />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-44 p-1.5 rounded-2xl !bg-white dark:!bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl"
            >
              <div className="space-y-0.5 !bg-transparent">
                {languageOptions.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer !border-0 !shadow-none ${
                      currentLang === item.code
                        ? "!bg-blue-50 text-blue-600 dark:!bg-blue-950/40 dark:text-blue-400"
                        : "!bg-transparent text-slate-700 dark:text-slate-300 hover:!bg-slate-100 dark:hover:!bg-slate-800"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 !bg-transparent">
                      <FlagIcon lang={item.code} />
                      <span>{item.label}</span>
                    </span>
                    {currentLang === item.code && (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Notification Bell */}
          <Popover open={notifOpen} onOpenChange={setNotifOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title={t.incomingTickets}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={8}
              collisionPadding={16}
              className="custom-notch-popover w-[calc(100vw-2rem)] sm:w-[340px] !p-0 !pt-8 !bg-transparent !border-0 !shadow-none !ring-0 !outline-none !overflow-visible"
            >
              <div
                style={{
                  filter: "drop-shadow(0 12px 28px rgba(15, 23, 42, 0.14))",
                }}
                className="relative"
              >
                <div
                  aria-hidden="true"
                  className="absolute -top-[30px] left-1/2 -translate-x-1/2 w-[68px] h-[68px] rounded-full bg-[#f8f7f8] dark:bg-slate-900 pointer-events-none"
                />
                <div className="relative z-10 rounded-[28px] bg-[#f8f7f8] dark:bg-slate-900">
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none">
                    <Bell
                      className="h-7 w-7 text-[#f49bb4] fill-[#f49bb4]"
                      strokeWidth={2}
                    />
                  </div>
                  <div className="pt-7 px-5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {t.incomingTickets}
                        {unreadCount > 0 && (
                          <span className="ml-1.5 rounded-full bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                            {unreadCount}
                          </span>
                        )}
                      </span>
                      {unreadCount > 0 && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={markAllAsRead}
                          onKeyDown={(e) =>
                            e.key === "Enter" && markAllAsRead()
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-500 transition-colors cursor-pointer select-none"
                        >
                          <Check className="h-3 w-3" />
                          {t.markAsRead}
                        </span>
                      )}
                    </div>

                    <div className="max-h-[280px] overflow-y-auto pb-3">
                      {incomingTickets.length === 0 ? (
                        <div className="py-6 text-center flex flex-col items-center justify-center gap-2">
                          <CheckCircle2 className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {t.noIncomingTickets}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col divide-y divide-slate-200/70 dark:divide-slate-800">
                          {incomingTickets.slice(0, 10).map((ticket) => {
                            const key = String(
                              ticket.id || ticket.ticketNumber
                            );
                            const isUnread = !readTicketIds.includes(key);
                            const formattedDate = formatSafeTicketDate(
                              ticket.createdAt
                            );

                            return (
                              <div
                                key={key}
                                role="button"
                                tabIndex={0}
                                onClick={() => markTicketAsRead(ticket)}
                                onKeyDown={(e) =>
                                  e.key === "Enter" &&
                                  markTicketAsRead(ticket)
                                }
                                className="group flex flex-col items-start py-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                                    {ticket.ticketNumber || `TKT-${ticket.id}`}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
                                      {String(
                                        ticket.status || "OPEN"
                                      ).replace(/_/g, " ")}
                                    </span>
                                    {isUnread && (
                                      <span className="w-2 h-2 rounded-full bg-[#f49bb4] shrink-0" />
                                    )}
                                  </div>
                                </div>
                                <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 line-clamp-1 mt-1">
                                  {ticket.title}
                                </p>
                                <div className="flex w-full items-center justify-between gap-2 text-[10px] font-medium text-slate-400 dark:text-slate-500 mt-1.5">
                                  <span className="truncate">
                                    {t.byRequester}{" "}
                                    {ticket.requester?.fullName ||
                                      ticket.requester?.username ||
                                      "User"}
                                  </span>
                                  {formattedDate && (
                                    <span className="inline-flex items-center gap-1 shrink-0">
                                      <Clock className="h-3 w-3" />
                                      {formattedDate}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-200/80 dark:border-slate-800 flex divide-x divide-slate-200/80 dark:divide-slate-800">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setNotifOpen(false);
                        sessionStorage.setItem("superadmin_workspace", "admin");
                        navigate("/tickets");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setNotifOpen(false);
                          sessionStorage.setItem(
                            "superadmin_workspace",
                            "admin"
                          );
                          navigate("/tickets");
                        }
                      }}
                      className="flex-1 py-3.5 text-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded-bl-[28px] transition-colors cursor-pointer select-none"
                    >
                      {t.viewAllTickets}
                    </div>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setNotifOpen(false)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && setNotifOpen(false)
                      }
                      className="w-24 py-3.5 text-center text-sm font-semibold tracking-wider text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded-br-[28px] transition-colors cursor-pointer select-none"
                    >
                      {t.ok}
                    </div>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Avatar */}
          <PopoverProfile />
        </div>
      </header>

      {/* Background Decorative Grids */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, color-mix(in srgb, var(--primary) 10%, transparent) 1px, transparent 1px),
              linear-gradient(to bottom, color-mix(in srgb, var(--primary) 10%, transparent) 1px, transparent 1px)`,
            backgroundSize: "40px 40px",
            maskImage:
              "radial-gradient(ellipse 80% 80% at 50% 50%, #000 20%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 80% 80% at 50% 50%, #000 20%, transparent 100%)",
          }}
        />
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      {/* Main Centered Content */}
      <div className="flex-1 flex items-center justify-center p-4 pb-12 relative z-10">
        <div className="w-full max-w-4xl">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20 mb-6">
              <Shield className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-3">
              {t.welcome}, {displayUsername}
            </h1>
            <p className="text-muted-foreground text-lg">{t.subtitle}</p>
          </motion.div>

          {/* Workspace Cards */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid md:grid-cols-2 gap-6"
          >
            {/* Card 1: Admin CMS */}
            <motion.div variants={itemVariants}>
              <div
                onClick={handleEnterAdmin}
                className="group relative flex flex-col h-full bg-card rounded-3xl border border-primary/10 p-8 shadow-lg hover:shadow-xl hover:border-primary/30 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <Settings className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mb-3">
                    {t.adminTitle}
                  </h2>
                  <p className="text-muted-foreground mb-8 flex-1">
                    {t.adminDesc}
                  </p>
                  <div className="mt-auto flex items-center text-primary font-semibold">
                    <span className="group-hover:mr-2 transition-all duration-300">
                      {t.enterCms}
                    </span>
                    <ArrowRight className="w-5 h-5 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300" />
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Card 2: User Portal */}
            <motion.div variants={itemVariants}>
              <div
                onClick={handleEnterPortal}
                className="group relative flex flex-col h-full bg-card rounded-3xl border border-blue-500/10 p-8 shadow-lg hover:shadow-xl hover:border-blue-500/30 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300">
                    <User className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mb-3">
                    {t.portalTitle}
                  </h2>
                  <p className="text-muted-foreground mb-8 flex-1">
                    {t.portalDesc}
                  </p>
                  <div className="mt-auto flex items-center text-primary font-semibold">
                    <span className="group-hover:mr-2 transition-all duration-300">
                      {t.enterPortal}
                    </span>
                    <ArrowRight className="w-5 h-5 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300" />
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Logout Button */}
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            className="mt-12 text-center"
          >
            <Button
              variant="ghost"
              onClick={handleSignOut}
              className="text-muted-foreground hover:text-foreground gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t.signOut}
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}