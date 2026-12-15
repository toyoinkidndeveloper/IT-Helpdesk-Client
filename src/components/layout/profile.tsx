import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";
import { asyncLogout } from "@/store/authUser/action";
import { useLanguage } from "@/context/LanguageContext";
import * as toastModule from "@/lib/toast";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { LogOut, User, ChevronDown } from "lucide-react";

const notify =
  (toastModule as any).notify ||
  (toastModule as any).toast ||
  (toastModule as any).default || {
    success: (msg: string) => console.log("SUCCESS:", msg),
    error: (msg: string) => console.error("ERROR:", msg),
  };

export function getAccountAvatarKey(authUser: any): string {
  if (!authUser) return "";
  const uniqueId =
    authUser.id ?? authUser.userId ?? authUser.username ?? authUser.email;
  return uniqueId ? `profile_avatar_user_${String(uniqueId).trim()}` : "";
}

export function getAccountProfileDataKey(authUser: any): string {
  if (!authUser) return "";
  const uniqueId = authUser.id ?? authUser.username ?? "default";
  return `profile_data_user_${String(uniqueId).trim()}`;
}

export default function PopoverProfile() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "en") as "en" | "id" | "ja";

  const authUser = useAppSelector((state: RootState) => state.authUser?.user);
  const avatarStorageKey = getAccountAvatarKey(authUser);
  const profileDataStorageKey = getAccountProfileDataKey(authUser);

  const [activeAvatar, setActiveAvatar] = useState<string | null>(null);
  const [savedProfile, setSavedProfile] = useState<{
    name?: string;
    email?: string;
    department?: string;
  } | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const syncProfileAndAvatar = useCallback(() => {
    try {
      localStorage.removeItem("dms-qa-avatar");
    } catch {
      // Abaikan
    }

    if (!authUser) {
      setActiveAvatar(null);
      setSavedProfile(null);
      return;
    }

    // 1. Sinkronkan Foto Profil
    const savedPerUserAvatar = avatarStorageKey
      ? localStorage.getItem(avatarStorageKey)
      : null;
    const avatarFromAuth =
      (authUser as any)?.avatar ||
      (authUser as any)?.photoUrl ||
      (authUser as any)?.profilePhoto ||
      null;

    setActiveAvatar(savedPerUserAvatar || avatarFromAuth || null);

    // 2. Sinkronkan Nama & Email Profil dari localStorage per-user
    try {
      const rawProfile = profileDataStorageKey
        ? localStorage.getItem(profileDataStorageKey)
        : null;
      if (rawProfile) {
        setSavedProfile(JSON.parse(rawProfile));
      } else {
        setSavedProfile(null);
      }
    } catch {
      setSavedProfile(null);
    }
  }, [authUser, avatarStorageKey, profileDataStorageKey]);

  useEffect(() => {
    syncProfileAndAvatar();
    window.addEventListener("storage", syncProfileAndAvatar);
    window.addEventListener("profile-avatar-updated", syncProfileAndAvatar);
    window.addEventListener("profile-data-updated", syncProfileAndAvatar);

    return () => {
      window.removeEventListener("storage", syncProfileAndAvatar);
      window.removeEventListener("profile-avatar-updated", syncProfileAndAvatar);
      window.removeEventListener("profile-data-updated", syncProfileAndAvatar);
    };
  }, [syncProfileAndAvatar]);

  const text =
    {
      en: {
        logout: "Log Out",
        profile: "My Profile",
      },
      id: {
        logout: "Keluar",
        profile: "Profil Saya",
      },
      ja: {
        logout: "ログアウト",
        profile: "マイプロフィール",
      },
    }[currentLang] || {
      logout: "Keluar",
      profile: "Profil Saya",
    };

  const extractName = () => {
    if (savedProfile?.name && savedProfile.name.trim()) {
      return savedProfile.name;
    }
    if (!authUser) return "User";
    if (typeof authUser.name === "string" && authUser.name.trim())
      return authUser.name;
    if (typeof authUser.fullName === "string" && authUser.fullName.trim())
      return authUser.fullName;
    if (typeof authUser.username === "string" && authUser.username.trim())
      return authUser.username;
    return "User";
  };

  const extractEmail = () => {
    if (savedProfile?.email && savedProfile.email.trim()) {
      return savedProfile.email;
    }
    if (!authUser) return "user@example.com";
    if (typeof authUser.email === "string" && authUser.email.trim())
      return authUser.email;
    return "user@example.com";
  };

  const activeName = extractName();
  const activeEmail = extractEmail();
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
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      setActiveAvatar(null);
      setSavedProfile(null);
      await dispatch(asyncLogout());
      localStorage.removeItem("dms-qa-name");
      localStorage.removeItem("dms-qa-email");
      localStorage.removeItem("dms-qa-dept");
      navigate("/");
    } catch (err: any) {
      notify.error(err?.message || "Logout failed");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="h-9 px-2 gap-1.5 sm:gap-2 hover:bg-slate-100/80 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-200 font-bold rounded-xl cursor-pointer animate-fade-in"
        >
          {activeAvatar ? (
            <img
              src={activeAvatar}
              alt={activeName}
              className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black uppercase shadow-xs">
              {initialLetter}
            </div>
          )}
          <span className="max-w-[90px] sm:max-w-[120px] truncate text-xs sm:text-sm hidden xs:block font-bold">
            {activeName}
          </span>
          <ChevronDown className="h-3 w-3 opacity-50 flex-shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-56 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl"
      >
        <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 mb-1.5 text-left">
          <p className="text-xs font-black text-slate-800 dark:text-white truncate font-sans">
            {activeName}
          </p>
          <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate mt-0.5">
            {activeEmail}
          </p>
        </div>
        <div className="space-y-0.5 text-left">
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
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full h-9 justify-start text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 mr-2 text-red-400" />
            {text.logout}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}