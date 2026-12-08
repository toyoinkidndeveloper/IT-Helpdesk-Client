import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";
import { asyncLogout } from "@/store/authUser/action";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { getTickets, type Ticket } from "@/services/api/tickets";
import * as toastModule from "@/lib/toast";
import { format } from "date-fns";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Home,
  CheckCircle2,
  Settings,
  Shield,
  FolderPlus,
  ChevronDown,
  ChevronRight,
  LogOut,
  User,
  Users,
  Sun,
  Moon,
  Bell,
  Check,
  Clock,
} from "lucide-react";

const notify =
  (toastModule as any).notify ||
  (toastModule as any).toast ||
  (toastModule as any).default || {
    success: (msg: string) => console.log("SUCCESS:", msg),
    error: (msg: string) => console.error("ERROR:", msg),
  };

const layoutNotificationTranslations = {
  en: {
    incomingTickets: "Incoming Tickets",
    markAsRead: "Mark all read",
    noIncomingTickets: "No incoming tickets right now.",
    byRequester: "By",
    viewAllTickets: "View All Tickets",
    ok: "OK",
    home: "Home",
    ticketCategories: "Ticket Categories",
    updateCategory: "Update Category",
    createCategory: "Create Category",
    users: "Users",
    updateUser: "Update User",
    createUser: "Create User",
    roles: "Roles",
    updateRole: "Update Role",
    createRole: "Create Role",
    departments: "Departments",
    updateDepartment: "Update Department",
    createDepartment: "Create Department",
    tickets: "Tickets",
    ticketDetail: "Ticket Detail",
  },
  id: {
    incomingTickets: "Tiket Masuk",
    markAsRead: "Tandai dibaca",
    noIncomingTickets: "Tidak ada tiket masuk saat ini.",
    byRequester: "Oleh",
    viewAllTickets: "Lihat Semua Tiket",
    ok: "OK",
    home: "Beranda",
    ticketCategories: "Kategori Tiket",
    updateCategory: "Perbarui Kategori",
    createCategory: "Tambah Kategori",
    users: "Pengguna",
    updateUser: "Perbarui Pengguna",
    createUser: "Tambah Pengguna",
    roles: "Peran",
    updateRole: "Perbarui Peran",
    createRole: "Tambah Peran",
    departments: "Departemen",
    updateDepartment: "Perbarui Departemen",
    createDepartment: "Tambah Departemen",
    tickets: "Tiket",
    ticketDetail: "Detail Tiket",
  },
  ja: {
    incomingTickets: "新着チケット",
    markAsRead: "すべて既読にする",
    noIncomingTickets: "現在新しいチケットはありません。",
    byRequester: "申請者:",
    viewAllTickets: "すべてのチケットを見る",
    ok: "OK",
    home: "ホーム",
    ticketCategories: "チケットカテゴリ",
    updateCategory: "カテゴリを更新",
    createCategory: "カテゴリを作成",
    users: "ユーザー",
    updateUser: "ユーザーを更新",
    createUser: "ユーザーを作成",
    roles: "役割",
    updateRole: "役割を更新",
    createRole: "役割を作成",
    departments: "部署",
    updateDepartment: "部署を更新",
    createDepartment: "部署を作成",
    tickets: "チケット",
    ticketDetail: "チケット詳細",
  },
};

function ITHelpdeskBrandLogo() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl !bg-white p-1 shadow-sm group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:rounded-lg group-data-[collapsible=icon]:p-0.5">
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="IT Helpdesk Systems & Solutions"
      >
        <path
          d="M21 43 V34 C21 20 32 11 46 11 C54 11 61 15 65 21"
          fill="none"
          stroke="#0284C7"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <rect x="16" y="33" width="7" height="15" rx="3.5" fill="#0284C7" />
        <path
          d="M19 48 C19 55 26 58 35 58"
          fill="none"
          stroke="#0284C7"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <rect
          x="27"
          y="23"
          width="48"
          height="33"
          rx="4"
          fill="#FFFFFF"
          stroke="#1E40AF"
          strokeWidth="4"
        />
        <path
          d="M44 56 L41 64 H61 L58 56"
          fill="none"
          stroke="#1E40AF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="36"
          y1="64"
          x2="66"
          y2="64"
          stroke="#1E40AF"
          strokeWidth="3.5"
        />
        <polyline
          points="35,48 45,39 52,44 67,30"
          fill="none"
          stroke="#0284C7"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points="60,30 67,30 67,37"
          fill="none"
          stroke="#0284C7"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="50"
          y="79"
          textAnchor="middle"
          fill="#0F172A"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="11.2"
          letterSpacing="0.2"
        >
          IT HELPDESK
        </text>
        <text
          x="50"
          y="89"
          textAnchor="middle"
          fill="#334155"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="700"
          fontSize="5.4"
          letterSpacing="0.4"
        >
          SYSTEMS &amp; SOLUTIONS
        </text>
      </svg>
    </div>
  );
}

function FlagIcon({ lang }: { lang: "id" | "en" | "ja" }) {
  if (lang === "id") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 sm:w-5 sm:h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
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
        className="w-4 h-4 sm:w-5 sm:h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
      >
        <rect width="24" height="24" fill="#FFFFFF" />
        <circle cx="12" cy="12" r="5.5" fill="#EF4444" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 sm:w-5 sm:h-5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
    >
      <rect width="24" height="24" fill="#1E3A8A" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#DC2626" strokeWidth="2" />
      <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M12 0V24M0 12H24" stroke="#DC2626" strokeWidth="3.5" />
    </svg>
  );
}

export function PopoverProfile() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const authUser = useAppSelector((state: RootState) => state.authUser?.user);

  const userIdKey = authUser?.id
    ? `user_${authUser.id}`
    : `user_${authUser?.username || "default"}`;

  const [activeAvatar, setActiveAvatar] = useState<string | null>(() => {
    return (
      localStorage.getItem(`profile_avatar_${userIdKey}`) ||
      (authUser as any)?.avatar ||
      (authUser as any)?.photoUrl ||
      localStorage.getItem("dms-qa-avatar") ||
      null
    );
  });

  useEffect(() => {
    const updateAvatarFromStorage = () => {
      const savedAvatar =
        localStorage.getItem(`profile_avatar_${userIdKey}`) ||
        localStorage.getItem("dms-qa-avatar");
      const avatarFromAuth =
        (authUser as any)?.avatar || (authUser as any)?.photoUrl;
      setActiveAvatar(savedAvatar || avatarFromAuth || null);
    };
    updateAvatarFromStorage();
    window.addEventListener("storage", updateAvatarFromStorage);
    window.addEventListener("profile-avatar-updated", updateAvatarFromStorage);
    return () => {
      window.removeEventListener("storage", updateAvatarFromStorage);
      window.removeEventListener(
        "profile-avatar-updated",
        updateAvatarFromStorage
      );
    };
  }, [authUser, userIdKey]);

  const text =
    {
      en: {
        logout: "Log Out",
        profile: "Profile",
        success: "Logged out successfully",
      },
      id: {
        logout: "Keluar",
        profile: "Profil",
        success: "Berhasil keluar akun",
      },
      ja: {
        logout: "ログアウト",
        profile: "マイプロフィール",
        success: "ログアウトに成功しました",
      },
    }[currentLang] || {
      logout: t("profile.logout"),
      profile: t("profile.profile"),
      success: "Logged out successfully",
    };

  const activeName =
    authUser?.username ||
    (authUser as any)?.fullName ||
    (authUser as any)?.name ||
    "admin";
  const activeEmail = authUser?.email || "admin@example.com";
  const initialLetter = activeName.charAt(0).toUpperCase();

  const handleOpenProfile = () => {
    const rawRole =
      typeof authUser?.role === "object"
        ? (authUser.role as any)?.name
        : authUser?.role;
    const normalizedRole = String(rawRole || "")
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    if (
      [
        "admin",
        "systemadmin",
        "administrator",
        "itadmin",
        "superadmin",
        "superadministrator",
      ].includes(normalizedRole)
    ) {
      navigate("/profile");
    } else {
      navigate("/portal/profile");
    }
  };

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem("superadmin_workspace");
      await dispatch(asyncLogout());
      localStorage.removeItem("dms-qa-name");
      localStorage.removeItem("dms-qa-email");
      notify.success(text.success);
      navigate("/");
    } catch (err: any) {
      notify.error(err.message || "Logout failed");
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="h-8 sm:h-9 px-1.5 sm:px-2 gap-1 sm:gap-1.5 hover:bg-slate-100/80 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-200 font-bold rounded-full cursor-pointer shrink-0"
        >
          {activeAvatar ? (
            <img
              src={activeAvatar}
              alt={activeName}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
            />
          ) : (
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black uppercase shadow-xs">
              {initialLetter}
            </div>
          )}
          <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-56 p-2 rounded-2xl !bg-white dark:!bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl"
      >
        <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 mb-1.5 text-left bg-transparent">
          <p className="text-xs font-black text-slate-800 dark:text-white truncate font-sans">
            {activeName}
          </p>
          <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate mt-0.5">
            {activeEmail}
          </p>
        </div>
        <div className="space-y-0.5 text-left bg-transparent">
          <Button
            variant="ghost"
            onClick={handleOpenProfile}
            className="w-full h-9 justify-start text-xs font-bold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
          >
            <User className="h-3.5 w-3.5 mr-2 text-slate-400" />
            {text.profile}
          </Button>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full h-9 justify-start text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 mr-2 text-red-400" />
            {text.logout}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  showSidebar?: boolean;
  items?: BreadcrumbItem[];
}

export default function Layout({
  children,
  title,
  showSidebar = true,
  items,
}: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language: activeLang, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const currentLang = (activeLang || "id") as "id" | "en" | "ja";
  const notifText =
    layoutNotificationTranslations[currentLang] ||
    layoutNotificationTranslations.en;

  const translateOrFallback = (key: string, fallback: string) => {
    const val = t(key);
    return !val || val === key ? fallback : val;
  };

  useEffect(() => {
    const pageTitle = title || t("sidebar.dashboard") || "Dashboard";
    document.title = `IT Helpdesk | ${pageTitle}`;
  }, [title, t]);

  const authUser = useAppSelector((state: RootState) => state.authUser?.user);
  const roleName =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role;
  const currentRole = String(roleName || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const isSuperadmin = ["superadmin", "superadministrator"].includes(
    currentRole
  );
  const isAdminOrSuperadmin = [
    "admin",
    "systemadmin",
    "administrator",
    "superadmin",
    "superadministrator",
  ].includes(currentRole);

  const readStorageKey = `helpdesk_read_tickets_${
    authUser?.id || authUser?.username || "admin"
  }`;

  const [masterDataOpen, setMasterDataOpen] = useState(true);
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
    if (!isAdminOrSuperadmin) return;
    try {
      const allTickets = await getTickets();
      const activeIncoming = (Array.isArray(allTickets) ? allTickets : [])
        .filter((item) => {
          const st = String(item.status || "")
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
  }, [isAdminOrSuperadmin]);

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

  const handleLanguageChange = (newLang: "id" | "en" | "ja") => {
    setLanguage(newLang);
  };

  const isActivePath = (path: string) =>
    location.pathname === path ||
    location.pathname.startsWith(`${path}/`);

  const masterDataItems = [
    { label: t("sidebar.users"), path: "/users", icon: User },
    { label: t("sidebar.roles"), path: "/roles", icon: Shield },
    { label: t("sidebar.departments"), path: "/departments", icon: Users },
    {
      label: t("sidebar.ticketCategories"),
      path: "/ticket-categories",
      icon: FolderPlus,
    },
  ];

  const languageOptions: { code: "id" | "en" | "ja"; label: string }[] = [
    { code: "id", label: "Bahasa Indonesia" },
    { code: "en", label: "English" },
    { code: "ja", label: "日本語" },
  ];

  const path = location.pathname;

  const getBreadcrumbs = () => {
    if (path === "/dashboard" || path === "/") return null;
    const crumbs: { label: string; to?: string }[] = [
      {
        label: translateOrFallback("common.home", notifText.home),
        to: "/dashboard",
      },
    ];

    if (path.startsWith("/ticket-categories")) {
      crumbs.push({
        label: translateOrFallback(
          "sidebar.ticketCategories",
          notifText.ticketCategories
        ),
        to: path === "/ticket-categories" ? undefined : "/ticket-categories",
      });
      if (path.includes("/update")) {
        crumbs.push({ label: notifText.updateCategory });
      } else if (path.includes("/create")) {
        crumbs.push({ label: notifText.createCategory });
      }
    } else if (path.startsWith("/users")) {
      crumbs.push({
        label: translateOrFallback("sidebar.users", notifText.users),
        to: path === "/users" ? undefined : "/users",
      });
      if (path.includes("/update")) {
        crumbs.push({ label: notifText.updateUser });
      } else if (path.includes("/create")) {
        crumbs.push({ label: notifText.createUser });
      }
    } else if (path.startsWith("/roles")) {
      crumbs.push({
        label: translateOrFallback("sidebar.roles", notifText.roles),
        to: path === "/roles" ? undefined : "/roles",
      });
      if (path.includes("/update")) {
        crumbs.push({ label: notifText.updateRole });
      } else if (path.includes("/create")) {
        crumbs.push({ label: notifText.createRole });
      }
    } else if (path.startsWith("/departments")) {
      crumbs.push({
        label: translateOrFallback(
          "sidebar.departments",
          notifText.departments
        ),
        to: path === "/departments" ? undefined : "/departments",
      });
      if (path.includes("/update")) {
        crumbs.push({ label: notifText.updateDepartment });
      } else if (path.includes("/create")) {
        crumbs.push({ label: notifText.createDepartment });
      }
    } else if (path.startsWith("/tickets")) {
      crumbs.push({
        label: translateOrFallback("sidebar.tickets", notifText.tickets),
        to: path === "/tickets" ? undefined : "/tickets",
      });
      if (path.includes("/detail")) {
        crumbs.push({ label: notifText.ticketDetail });
      }
    } else if (title) {
      crumbs.push({ label: title });
    }

    return crumbs.length > 1 ? crumbs : null;
  };

  const breadcrumbs =
    items && items.length > 0
      ? items.map((item) => ({ label: item.label, to: item.href }))
      : getBreadcrumbs();

  const darkNavySidebarVars = {
    "--sidebar": "#0B132B",
    "--sidebar-foreground": "#F8FAFC",
    "--sidebar-primary": "#2563EB",
    "--sidebar-primary-foreground": "#FFFFFF",
    "--sidebar-accent": "#1E293B",
    "--sidebar-accent-foreground": "#FFFFFF",
    "--sidebar-border": "#1E293B",
    "--sidebar-ring": "#3B82F6",
  } as React.CSSProperties;

  const permanentWatermarkFooter = (
    <footer className="w-full py-5 px-3 mt-auto text-center text-[11px] leading-relaxed text-slate-400 dark:text-slate-500 select-none !bg-transparent">
      <p className="!bg-transparent">
        {t("layout.copyright").replace("{year}", "2026")}
      </p>
      <p className="!bg-transparent">{t("layout.allRightsReserved")}</p>
      <p className="mt-1 text-[10px] text-slate-400/80 dark:text-slate-600 bg-transparent">
        Project by Lukman Pirmansyah (IT)
      </p>
    </footer>
  );

  const incomingTicketsLabel = translateOrFallback(
    "layout.incomingTickets",
    notifText.incomingTickets
  );
  const markAsReadLabel = translateOrFallback(
    "layout.markAsRead",
    notifText.markAsRead
  );
  const noIncomingTicketsLabel = translateOrFallback(
    "layout.noIncomingTickets",
    notifText.noIncomingTickets
  );
  const byRequesterLabel = translateOrFallback(
    "layout.byRequester",
    notifText.byRequester
  );
  const viewAllTicketsLabel = translateOrFallback(
    "layout.viewAllTickets",
    notifText.viewAllTickets
  );

  const headerBar = (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-2.5 sm:px-6 w-full">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {showSidebar && (
          <SidebarTrigger className="h-8 w-8 shrink-0 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" />
        )}
        <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
          {title || t("sidebar.dashboard")}
        </span>
      </div>

      <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
        {/* TOMBOL HOME KEMBALI KE PORTAL SUPERADMIN (/role-selection) */}
        {isSuperadmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/role-selection")}
            className="h-8 w-8 sm:w-auto sm:h-9 px-0 sm:px-3 gap-1.5 rounded-xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shadow-2xs shrink-0"
            title={notifText.home}
          >
            <Home className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="hidden sm:inline">{notifText.home}</span>
          </Button>
        )}

        {/* TOMBOL DARK / LIGHT MODE */}
        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-2xs shrink-0"
          title={theme === "dark" ? "Light Mode" : "Dark Mode"}
        >
          {theme === "dark" ? (
            <Moon className="h-4 w-4 text-blue-400" />
          ) : (
            <Sun className="h-4 w-4 text-amber-500 fill-amber-400" />
          )}
        </Button>

        {/* TOMBOL PILIH BAHASA */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shadow-2xs shrink-0"
              title={t("language.switchLanguage")}
            >
              <FlagIcon lang={activeLang as "id" | "en" | "ja"} />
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
                  onClick={() => handleLanguageChange(item.code)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer !border-0 !shadow-none ${
                    activeLang === item.code
                      ? "!bg-blue-50 text-blue-600 dark:!bg-blue-950/40 dark:text-blue-400"
                      : "!bg-transparent text-slate-700 dark:text-slate-300 hover:!bg-slate-100 dark:hover:!bg-slate-800"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 !bg-transparent">
                    <FlagIcon lang={item.code} />
                    <span>{item.label}</span>
                  </span>
                  {activeLang === item.code && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* NOTIFIKASI TIKET MASUK ADMIN & SUPERADMIN (DESAIN NOTCH LONCENG PATEN) */}
        <Popover open={notifOpen} onOpenChange={setNotifOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              title={incomingTicketsLabel}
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
            collisionPadding={12}
            className="custom-notch-popover w-[calc(100vw-1.5rem)] max-w-[340px] !p-0 !pt-8 !bg-transparent !border-0 !shadow-none !ring-0 !outline-none !overflow-visible"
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

                <div className="pt-7 px-4 sm:px-5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {incomingTicketsLabel}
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
                        onKeyDown={(e) => e.key === "Enter" && markAllAsRead()}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-500 transition-colors cursor-pointer select-none shrink-0"
                      >
                        <Check className="h-3 w-3" />
                        {markAsReadLabel}
                      </span>
                    )}
                  </div>

                  <div className="max-h-[260px] sm:max-h-[280px] overflow-y-auto pb-3">
                    {incomingTickets.length === 0 ? (
                      <div className="py-6 text-center flex flex-col items-center justify-center gap-2">
                        <CheckCircle2 className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {noIncomingTicketsLabel}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col divide-y divide-slate-200/70 dark:divide-slate-800">
                        {incomingTickets.slice(0, 10).map((ticket) => {
                          const key = String(ticket.id || ticket.ticketNumber);
                          const isUnread = !readTicketIds.includes(key);
                          return (
                            <div
                              key={key}
                              role="button"
                              tabIndex={0}
                              onClick={() => markTicketAsRead(ticket)}
                              onKeyDown={(e) =>
                                e.key === "Enter" && markTicketAsRead(ticket)
                              }
                              className="group flex flex-col items-start py-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                            >
                              <div className="flex w-full items-center justify-between gap-2">
                                <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                                  {ticket.ticketNumber || `TKT-${ticket.id}`}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
                                    {String(ticket.status || "OPEN").replace(
                                      /_/g,
                                      " "
                                    )}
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
                                  {byRequesterLabel}{" "}
                                  {ticket.requester?.fullName ||
                                    ticket.requester?.username ||
                                    "User"}
                                </span>
                                {ticket.createdAt && (
                                  <span className="inline-flex items-center gap-1 shrink-0">
                                    <Clock className="h-3 w-3" />
                                    {format(
                                      new Date(ticket.createdAt),
                                      "dd MMM HH:mm"
                                    )}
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
                      navigate("/tickets");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setNotifOpen(false);
                        navigate("/tickets");
                      }
                    }}
                    className="flex-1 py-3.5 text-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded-bl-[28px] transition-colors cursor-pointer select-none"
                  >
                    {viewAllTicketsLabel}
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setNotifOpen(false)}
                    onKeyDown={(e) => e.key === "Enter" && setNotifOpen(false)}
                    className="w-24 py-3.5 text-center text-sm font-semibold tracking-wider text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded-br-[28px] transition-colors cursor-pointer select-none"
                  >
                    {notifText.ok}
                  </div>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <PopoverProfile />
      </div>
    </header>
  );

  const breadcrumbBar = breadcrumbs && (
    <nav
      aria-label="Breadcrumb"
      className="px-3 sm:px-6 pt-3 pb-1 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-slate-400 dark:text-slate-500"
    >
      {breadcrumbs.map((item, idx) => {
        const isLast = idx === breadcrumbs.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && (
              <span className="text-slate-300 dark:text-slate-600">&gt;</span>
            )}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={
                  isLast
                    ? "text-blue-600 dark:text-blue-400 font-semibold"
                    : ""
                }
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );

  if (!showSidebar) {
    return (
      <div className="min-h-dvh flex flex-col bg-slate-50/50 dark:bg-slate-950 overflow-x-hidden w-full">
        {headerBar}
        {breadcrumbBar}
        <main className="flex-1 min-w-0 w-full">{children}</main>
        {permanentWatermarkFooter}
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen={true} style={darkNavySidebarVars}>
      <Sidebar
        collapsible="icon"
        style={darkNavySidebarVars}
        className="!border-r border-slate-800 !bg-[#0B132B] !text-slate-100 [&[data-sidebar=sidebar]]:!bg-[#0B132B] [&[data-sidebar=sidebar]]:!text-slate-100 [&[data-slot=sidebar-inner]]:!bg-[#0B132B]"
      >
        <SidebarHeader className="!p-3 group-data-[collapsible=icon]:!p-2 !border-b !border-slate-800/80 !bg-[#0B132B]">
          <Link
            to="/dashboard"
            className="flex items-center gap-3.5 rounded-2xl border border-slate-800/90 bg-[#0F182E] p-3 transition-colors hover:border-slate-700/90 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:!bg-transparent group-data-[collapsible=icon]:p-0"
          >
            <ITHelpdeskBrandLogo />
            <div className="flex flex-col text-left overflow-hidden !bg-transparent group-data-[collapsible=icon]:hidden">
              <span className="text-[15px] font-bold !text-white leading-tight tracking-tight truncate">
                IT Helpdesk
              </span>
              <span className="text-xs !text-blue-500 font-medium mt-0.5 truncate">
                Administration
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent className="!bg-[#0B132B] !text-slate-100 !py-2 !px-0 overflow-x-hidden">
          <SidebarGroup className="!bg-transparent !shadow-none !border-0 !p-2">
            <SidebarGroupLabel className="!bg-transparent !text-slate-400 text-xs font-medium px-2 mb-1.5">
              {t("sidebar.application")}
            </SidebarGroupLabel>
            <SidebarGroupContent className="!bg-transparent">
              <SidebarMenu className="gap-1">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={isActivePath("/dashboard")}
                    tooltip={t("sidebar.dashboard")}
                    className="!text-slate-200 hover:!bg-white/10 hover:!text-white data-[active=true]:!bg-blue-600 data-[active=true]:!text-white rounded-xl h-10 transition-colors"
                  >
                    <Link to="/dashboard">
                      <Home className="h-4 w-4 shrink-0" />
                      <span>{t("sidebar.dashboard")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={isActivePath("/tickets")}
                    tooltip={t("sidebar.tickets")}
                    className="!text-slate-200 hover:!bg-white/10 hover:!text-white data-[active=true]:!bg-blue-600 data-[active=true]:!text-white rounded-xl h-10 transition-colors"
                  >
                    <Link to="/tickets">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{t("sidebar.tickets")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setMasterDataOpen(!masterDataOpen)}
                    tooltip={t("sidebar.masterData")}
                    className="!text-slate-200 hover:!bg-white/10 hover:!text-white rounded-xl h-10 justify-between cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Settings className="h-4 w-4 shrink-0" />
                      <span className="truncate min-w-0 group-data-[collapsible=icon]:hidden">
                        {t("sidebar.masterData")}
                      </span>
                    </span>
                    <span className="group-data-[collapsible=icon]:hidden shrink-0">
                      {masterDataOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 !text-slate-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 !text-slate-400" />
                      )}
                    </span>
                  </SidebarMenuButton>

                  {masterDataOpen && (
                    <SidebarMenuSub className="!border-slate-700/80 !bg-transparent mt-1 space-y-1 group-data-[collapsible=icon]:hidden">
                      {masterDataItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <SidebarMenuSubItem key={item.path}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={isActivePath(item.path)}
                              className="!text-slate-300 hover:!bg-white/10 hover:!text-white data-[active=true]:!bg-blue-600 data-[active=true]:!text-white rounded-lg h-9 transition-colors"
                            >
                              <Link to={item.path}>
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>

      <SidebarInset className="bg-slate-50/60 dark:bg-slate-950 flex flex-col min-h-dvh min-w-0 w-full overflow-x-hidden">
        {headerBar}
        {breadcrumbBar}
        <main className="flex-1 flex flex-col min-w-0 w-full">{children}</main>
        {permanentWatermarkFooter}
      </SidebarInset>
    </SidebarProvider>
  );
}