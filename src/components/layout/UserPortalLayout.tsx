import { AppFooter } from "./AppFooter";
import React from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { Button } from "@/components/ui/button";
import { Home, Ticket, Sun, Moon } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import PopoverProfile from "./profile";
import NotificationDropdown from "@/components/common/NotificationDropdown";

interface UserPortalLayoutProps {
  children: React.ReactNode;
}

export default function UserPortalLayout({ children }: UserPortalLayoutProps) {
  const { language } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const authUser = useSelector((state: RootState) => state.authUser?.user);

  const rawRole =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role;
  const normalizedRole = String(rawRole || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const isSuperadmin = ["superadmin", "superadministrator"].includes(
    normalizedRole
  );
  const isAdmin = [
    "admin",
    "systemadmin",
    "administrator",
    "itadmin",
  ].includes(normalizedRole);

  // Superadmin kembali ke portal pemilihan awal (/role-selection)
  const homePath = isSuperadmin
    ? "/role-selection"
    : isAdmin
    ? "/dashboard"
    : "/portal";

  const navText = {
    en: { home: "Home", tickets: "Tickets" },
    id: { home: "Beranda", tickets: "Tiket Saya" },
    ja: { home: "ホーム", tickets: "チケット" },
  }[(language as "en" | "id" | "ja") || "en"] || {
    home: "Home",
    tickets: "Tickets",
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-foreground flex flex-col justify-between w-full overflow-x-hidden font-sans">
      {/* FIXED TOP NAVBAR */}
      <header className="sticky top-0 z-40 w-full border-b bg-white dark:bg-slate-900 shadow-[0px_1px_3px_rgba(0,0,0,0.02)] border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          {/* SISI KIRI: LOGO & MENU UTAMA */}
          <div className="flex items-center gap-2 sm:gap-6 min-w-0 mr-auto">
            <Link
              to={homePath}
              className="flex items-center gap-1.5 font-bold text-sm sm:text-base text-slate-800 dark:text-white flex-shrink-0"
            >
              <img
                src="/pwa-192x192.png"
                alt="IT Helpdesk"
                className="h-6 w-auto object-contain sm:h-7"
              />
              <span className="hidden xs:inline">IT Portal</span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2 ml-2 sm:ml-4 font-medium shrink-0">
              <Link to={homePath}>
                <Button
                  variant="ghost"
                  className="h-8 sm:h-9 px-2 sm:px-3 gap-1.5 text-[12px] sm:text-sm text-zinc-600 dark:text-zinc-300 font-bold hover:bg-slate-100/80 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{navText.home}</span>
                </Button>
              </Link>

              <Link to="/portal/tickets">
                <Button
                  variant="ghost"
                  className="h-8 sm:h-9 px-2 sm:px-3 gap-1.5 text-[12px] sm:text-sm text-zinc-600 dark:text-zinc-300 font-bold hover:bg-slate-100/80 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Ticket className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{navText.tickets}</span>
                </Button>
              </Link>
            </nav>
          </div>

          {/* SISI KANAN: PANEL KONTROL */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all border border-zinc-200 dark:border-zinc-700 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center cursor-pointer shadow-2xs"
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            >
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-blue-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
            </button>

            <div className="scale-90 sm:scale-100 origin-center">
              <LanguageSwitcher />
            </div>

            <div className="scale-95 sm:scale-100">
              <NotificationDropdown />
            </div>

            <PopoverProfile />
          </div>
        </div>
      </header>

      {/* BODY KONTEN UTAMA */}
      <main className="w-full flex-1 flex flex-col justify-center items-center py-6 sm:py-12 px-4 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-7xl mx-auto flex flex-col items-center">
          {children}
        </div>
      </main>

      <AppFooter />
    </div>
  );
}