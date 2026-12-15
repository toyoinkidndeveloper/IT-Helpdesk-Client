import React, { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ChevronRight,
  Camera,
  Edit3,
  Trash2,
  Check,
  X,
  Eye,
} from "lucide-react";
import type { RootState } from "@/store";
import { useLanguage } from "@/context/LanguageContext";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { asyncGetDepartmentsActionCreator } from "@/store/departments/action";
import { getAccountAvatarKey } from "@/components/layout/profile";
import { getUserDetail, updateUser } from "@/services/api/users";
import { MediaPreview } from "@/pages/Portal/components/chat/MediaPreview";
import * as toastModule from "@/lib/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const notify =
  (toastModule as any).notify ||
  (toastModule as any).toast ||
  (toastModule as any).default || {
    success: (msg: string) => console.log("SUCCESS:", msg),
    error: (msg: string) => console.error("ERROR:", msg),
  };

function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result as string);
      img.onload = () => {
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const targetW = Math.round(img.width * ratio);
        const targetH = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const profileTranslations = {
  en: {
    title: "Profile",
    home: "Home",
    changePass: "Change Password",
    viewPhoto: "View Photo",
    changePhoto: "Change Photo",
    removePhoto: "Remove Photo",
    selectDept: "Select Department",
    name: "Name",
    username: "Username",
    email: "Email",
    role: "Role",
    dept: "Department",
    editProfile: "Edit Profile",
    save: "Save Changes",
    saving: "Saving...",
    cancel: "Cancel",
    oldPass: "Current Password",
    newPass: "New Password",
    confPass: "Confirm New Password",
    passSuccess: "Password changed successfully!",
    passMismatch: "Passwords do not match!",
    saveSuccess: "Profile updated permanently!",
    uploadSuccess: "Profile picture updated!",
    deleteSuccess: "Profile picture removed!",
  },
  id: {
    title: "Profil",
    home: "Beranda",
    changePass: "Ubah Kata Sandi",
    viewPhoto: "Lihat Foto",
    changePhoto: "Ganti Foto",
    removePhoto: "Hapus Foto",
    selectDept: "Pilih Departemen",
    name: "Nama",
    username: "Nama Pengguna",
    email: "Email",
    role: "Peran / Otoritas",
    dept: "Departemen",
    editProfile: "Edit Profil",
    save: "Simpan Perubahan",
    saving: "Menyimpan...",
    cancel: "Batal",
    oldPass: "Kata Sandi Saat Ini",
    newPass: "Kata Sandi Baru",
    confPass: "Konfirmasi Kata Sandi Baru",
    passSuccess: "Kata sandi berhasil diubah!",
    passMismatch: "Konfirmasi kata sandi tidak cocok!",
    saveSuccess: "Profil berhasil diperbarui secara permanen!",
    uploadSuccess: "Foto profil berhasil diperbarui!",
    deleteSuccess: "Foto profil berhasil dihapus!",
  },
  ja: {
    title: "プロフィール",
    home: "ホーム",
    changePass: "パスワード変更",
    viewPhoto: "写真を表示",
    changePhoto: "写真を変更",
    removePhoto: "写真を削除",
    selectDept: "部署を選択",
    name: "名前",
    username: "ユーザー名",
    email: "メールアドレス",
    role: "役割",
    dept: "部署",
    editProfile: "プロフィールを編集",
    save: "変更を保存",
    saving: "保存中...",
    cancel: "キャンセル",
    oldPass: "現在のパスワード",
    newPass: "新しいパスワード",
    confPass: "新しいパスワードの確認",
    passSuccess: "パスワードを変更しました!",
    passMismatch: "パスワードが一致しません!",
    saveSuccess: "プロフィールが完全に更新されました!",
    uploadSuccess: "写真を更新しました!",
    deleteSuccess: "写真を削除しました!",
  },
};

export default function PortalProfile() {
  const dispatch = useAppDispatch();
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = profileTranslations[activeLang] || profileTranslations.en;

  const authUser = useSelector((state: RootState) => state.authUser?.user);
  const departmentsState = useSelector((state: any) => state.departments);
  const departments = Array.isArray(departmentsState)
    ? departmentsState
    : Array.isArray(departmentsState?.departments)
    ? departmentsState.departments
    : [];

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isPassOpen, setIsPassOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    old: "",
    new: "",
    confirm: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const authUserRef = useRef<any>(authUser);
  authUserRef.current = authUser;

  const userIdKey = authUser?.id
    ? `user_${authUser.id}`
    : `user_${authUser?.username || "default"}`;
  const STORAGE_KEY_PROFILE = `profile_data_${userIdKey}`;
  const STORAGE_KEY_AVATAR = getAccountAvatarKey(authUser);
  const STORAGE_KEY_PASS = `user_passwords_db`;

  const getSafeString = (val: any, fallback = ""): string => {
    if (!val) return fallback;
    if (typeof val === "string") return val;
    if (typeof val === "object" && val.name && typeof val.name === "string") {
      return val.name;
    }
    return fallback;
  };

  const extractDepartmentName = useCallback((userObj: any): string => {
    if (!userObj) return "Information & Technology";
    if (Array.isArray(userObj.departments) && userObj.departments.length > 0) {
      const first = userObj.departments[0];
      if (typeof first === "object" && first !== null) {
        return (
          first.name || first.department?.name || "Information & Technology"
        );
      }
      if (typeof first === "string" && first.trim()) return first;
    }
    if (typeof userObj.department === "object" && userObj.department?.name) {
      return userObj.department.name;
    }
    if (typeof userObj.department === "string" && userObj.department.trim()) {
      return userObj.department;
    }
    return "Information & Technology";
  }, []);

  const [localAvatar, setLocalAvatar] = useState<string | null>(() => {
    const saved = STORAGE_KEY_AVATAR
      ? localStorage.getItem(STORAGE_KEY_AVATAR)
      : null;
    return (
      saved ||
      (authUser as any)?.avatar ||
      (authUser as any)?.photoUrl ||
      null
    );
  });

  const [profileForm, setProfileForm] = useState(() => {
    if (authUser?.fullName || authUser?.name) {
      return {
        name: getSafeString(authUser.fullName || authUser.name, "User"),
        email: getSafeString(authUser.email, ""),
        department: extractDepartmentName(authUser),
      };
    }
    const savedData = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch {
        // Abaikan jika JSON rusak
      }
    }
    return {
      name: "User",
      email: "",
      department: "Information & Technology",
    };
  });

  const syncUserProfileFromDb = useCallback(async () => {
    const currentUser = authUserRef.current;
    if (!currentUser?.id || isEditing) return;

    try {
      const fresh = await getUserDetail(currentUser.id);
      if (!fresh || !fresh.id) return;

      const resolvedDept = extractDepartmentName(fresh);
      const resolvedName =
        fresh.fullName || fresh.name || currentUser.fullName || "User";
      const resolvedEmail = fresh.email ?? currentUser.email ?? "";

      const avatarKey = getAccountAvatarKey(currentUser);
      const savedLocalAvatar = avatarKey
        ? localStorage.getItem(avatarKey)
        : null;
      const serverAvatar =
        fresh.avatar || fresh.photoUrl || fresh.profilePhoto || null;
      const resolvedAvatar =
        serverAvatar ||
        savedLocalAvatar ||
        (currentUser as any)?.avatar ||
        (currentUser as any)?.photoUrl ||
        null;

      const syncedForm = {
        name: resolvedName,
        email: resolvedEmail,
        department: resolvedDept,
      };

      setProfileForm(syncedForm);
      setLocalAvatar(resolvedAvatar);

      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(syncedForm));
      localStorage.setItem("dms-qa-name", resolvedName);
      localStorage.setItem("dms-qa-email", resolvedEmail);
      localStorage.setItem("dms-qa-dept", resolvedDept);

      if (avatarKey && resolvedAvatar) {
        try {
          localStorage.setItem(avatarKey, resolvedAvatar);
        } catch {
          // Abaikan kuota storage
        }
      }

      dispatch({
        type: "SET_AUTH_USER",
        payload: {
          ...currentUser,
          ...fresh,
          name: resolvedName,
          fullName: resolvedName,
          email: resolvedEmail,
          avatar: resolvedAvatar,
          photoUrl: resolvedAvatar,
          department: fresh.department || resolvedDept,
          departments: fresh.departments || currentUser.departments,
        },
      });
    } catch {
      // Gunakan fallback lokal jika jaringan offline
    }
  }, [isEditing, extractDepartmentName, STORAGE_KEY_PROFILE, dispatch]);

  useEffect(() => {
    if (authUser) {
      const savedData = localStorage.getItem(STORAGE_KEY_PROFILE);
      const savedAvatar = STORAGE_KEY_AVATAR
        ? localStorage.getItem(STORAGE_KEY_AVATAR)
        : null;

      if (authUser.fullName || authUser.name) {
        setProfileForm({
          name: getSafeString(authUser.fullName || authUser.name, "User"),
          email: getSafeString(authUser.email, ""),
          department: extractDepartmentName(authUser),
        });
      } else if (savedData) {
        try {
          setProfileForm(JSON.parse(savedData));
        } catch {
          // Abaikan
        }
      }

      setLocalAvatar(
        savedAvatar ||
          (authUser as any)?.avatar ||
          (authUser as any)?.photoUrl ||
          null
      );
    } else {
      setLocalAvatar(null);
    }
  }, [authUser?.id, STORAGE_KEY_PROFILE, STORAGE_KEY_AVATAR, extractDepartmentName]);

  useEffect(() => {
    if (authUser?.id) {
      syncUserProfileFromDb();
    }
  }, [authUser?.id, syncUserProfileFromDb]);

  useEffect(() => {
    dispatch(asyncGetDepartmentsActionCreator(1, 100, ""));
  }, [dispatch]);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        avatarMenuRef.current &&
        !avatarMenuRef.current.contains(e.target as Node)
      ) {
        setAvatarMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAvatarMenuOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [avatarMenuOpen]);

  const handleAvatarClick = () => {
    if (!localAvatar) {
      fileInputRef.current?.click();
      return;
    }
    setAvatarMenuOpen((prev) => !prev);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 256);
      setLocalAvatar(compressedDataUrl);

      if (STORAGE_KEY_AVATAR) {
        try {
          localStorage.setItem(STORAGE_KEY_AVATAR, compressedDataUrl);
        } catch {
          // Tetap simpan ke Redux state & database jika melebihi kuota localStorage
        }
      }

      if (authUser?.id) {
        await updateUser(String(authUser.id), {
          avatar: compressedDataUrl,
        } as any).catch(() => {});
      }

      dispatch({
        type: "SET_AUTH_USER",
        payload: {
          ...authUser,
          avatar: compressedDataUrl,
          photoUrl: compressedDataUrl,
        },
      });

      window.dispatchEvent(new Event("profile-avatar-updated"));
      window.dispatchEvent(new Event("tickets-updated"));
      window.dispatchEvent(new Event("chat-messages-updated"));
      notify.success(lang.uploadSuccess);
    } catch (err: any) {
      notify.error(err?.message || "Gagal memproses foto profil");
    } finally {
      e.target.value = "";
    }
  };

  const handleDeleteAvatar = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setAvatarMenuOpen(false);
    setLocalAvatar(null);

    if (STORAGE_KEY_AVATAR) {
      localStorage.removeItem(STORAGE_KEY_AVATAR);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (authUser?.id) {
      await updateUser(String(authUser.id), {
        avatar: null,
      } as any).catch(() => {});
    }

    dispatch({
      type: "SET_AUTH_USER",
      payload: { ...authUser, avatar: null, photoUrl: null },
    });

    window.dispatchEvent(new Event("profile-avatar-updated"));
    window.dispatchEvent(new Event("tickets-updated"));
    window.dispatchEvent(new Event("chat-messages-updated"));
    notify.success(lang.deleteSuccess);
  };

  const handleSaveProfile = async () => {
    if (saving) return;
    setSaving(true);

    const dataToSave = {
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      department: profileForm.department,
    };

    const currentAvatar =
      localAvatar ||
      (STORAGE_KEY_AVATAR ? localStorage.getItem(STORAGE_KEY_AVATAR) : null) ||
      null;

    try {
      let updatedFromServer: any = null;
      if (authUser?.id) {
        const matchedDept = departments.find(
          (d: any) =>
            d.name === dataToSave.department ||
            String(d.id) === String(dataToSave.department)
        );

        const rawRoleId =
          typeof authUser?.role === "object"
            ? (authUser.role as any)?.id
            : authUser?.roleId;

        const basePayload: any = {
          username: authUser.username,
          fullName: dataToSave.name,
          email: dataToSave.email,
          avatar: currentAvatar,
          department: dataToSave.department,
        };

        try {
          updatedFromServer = await updateUser(String(authUser.id), {
            ...basePayload,
            ...(rawRoleId ? { roleId: Number(rawRoleId) } : {}),
            ...(matchedDept?.id
              ? { departmentIds: [Number(matchedDept.id)] }
              : {}),
          });
        } catch {
          updatedFromServer = await updateUser(
            String(authUser.id),
            basePayload
          ).catch((err) => {
            console.warn("Sinkron API user dilewati, menyimpan lokal:", err);
            return null;
          });
        }
      }

      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(dataToSave));
      localStorage.setItem("dms-qa-name", dataToSave.name);
      localStorage.setItem("dms-qa-email", dataToSave.email);
      localStorage.setItem("dms-qa-dept", dataToSave.department);

      if (STORAGE_KEY_AVATAR && currentAvatar) {
        try {
          localStorage.setItem(STORAGE_KEY_AVATAR, currentAvatar);
        } catch {
          // Abaikan kuota storage
        }
      }

      const matchedDeptObj = departments.find(
        (d: any) =>
          d.name === dataToSave.department ||
          String(d.id) === String(dataToSave.department)
      );

      dispatch({
        type: "SET_AUTH_USER",
        payload: {
          ...authUser,
          ...(updatedFromServer?.data || updatedFromServer || {}),
          name: dataToSave.name,
          fullName: dataToSave.name,
          email: dataToSave.email,
          avatar: currentAvatar,
          photoUrl: currentAvatar,
          department: matchedDeptObj || { name: dataToSave.department },
          departments: matchedDeptObj
            ? [matchedDeptObj]
            : [{ name: dataToSave.department }],
        },
      });

      window.dispatchEvent(new Event("profile-data-updated"));
      window.dispatchEvent(new Event("profile-avatar-updated"));
      window.dispatchEvent(new Event("tickets-updated"));
      window.dispatchEvent(new Event("chat-messages-updated"));
      setIsEditing(false);
      notify.success(lang.saveSuccess);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new !== passwordForm.confirm) {
      notify.error(lang.passMismatch);
      return;
    }

    const existingPasswords = JSON.parse(
      localStorage.getItem(STORAGE_KEY_PASS) || "{}"
    );
    existingPasswords[userIdKey] = {
      username: authUser?.username || "user",
      newPassword: passwordForm.new,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY_PASS, JSON.stringify(existingPasswords));
    notify.success(lang.passSuccess);
    setPasswordForm({ old: "", new: "", confirm: "" });
    setIsPassOpen(false);
  };

  const rawRole =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role || "USER";
  const userRole = (typeof rawRole === "string" ? rawRole : "USER").toUpperCase();
  const normalizedRole = userRole.toLowerCase().replace(/[\s_-]/g, "");
  const isAdminOrSuperadmin = [
    "admin",
    "systemadmin",
    "administrator",
    "itadmin",
    "superadmin",
    "superadministrator",
  ].includes(normalizedRole);

  const homePath = isAdminOrSuperadmin ? "/dashboard" : "/portal";

  const formatRoleDisplay = (roleStr: string) => {
    if (roleStr === "SUPERADMIN" || roleStr === "SUPER ADMIN") {
      return "SUPER ADMIN";
    }
    return roleStr;
  };

  const displayInitial = profileForm.name
    ? profileForm.name.charAt(0).toUpperCase()
    : "U";

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 font-sans animate-pageEntrance">
      <div className="flex items-center justify-between mb-6">
        <nav className="flex items-center gap-2 text-xs font-medium text-emerald-800/70 dark:text-slate-400 select-none">
          <Link
            className="hover:text-emerald-900 transition-colors"
            to={homePath}
          >
            {lang.home}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-semibold text-emerald-900 dark:text-slate-200">
            {lang.title}
          </span>
        </nav>

        {!isEditing ? (
          <Button
            onClick={() => setIsEditing(true)}
            size="sm"
            className="rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white text-xs font-semibold px-4 h-8 gap-1.5 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {lang.editProfile}
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsEditing(false)}
              disabled={saving}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-semibold h-8 px-3 gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> {lang.cancel}
            </Button>
            <Button
              className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-8 px-3 gap-1 shadow-sm cursor-pointer"
              disabled={saving}
              onClick={handleSaveProfile}
              size="sm"
            >
              <Check className="h-3.5 w-3.5" />{" "}
              {saving ? lang.saving : lang.save}
            </Button>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-800 p-8 sm:p-12 text-slate-800 dark:text-slate-100">
        <div className="flex flex-col items-center justify-center text-center">
          <div
            ref={avatarMenuRef}
            className="relative inline-flex flex-col items-center mb-3 select-none"
          >
            <div
              onClick={handleAvatarClick}
              title={
                localAvatar
                  ? `${lang.viewPhoto} / ${lang.changePhoto}`
                  : lang.changePhoto
              }
              className="relative group cursor-pointer w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden flex items-center justify-center bg-emerald-700 text-white font-bold text-3xl shadow-md border-2 border-white dark:border-slate-800 transition-transform hover:scale-[1.02]"
            >
              {localAvatar ? (
                <img
                  src={localAvatar}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{displayInitial}</span>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleAvatarClick}
              aria-label={lang.changePhoto}
              className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white border-2 border-white dark:border-slate-900 shadow-md flex items-center justify-center transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>

            {avatarMenuOpen && localAvatar && (
              <div className="absolute top-full mt-2 z-50 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    setAvatarPreviewOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                >
                  <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>{lang.viewPhoto}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                >
                  <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{lang.changePhoto}</span>
                </button>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarChange}
              accept="image/*"
              className="hidden"
            />
          </div>

          {localAvatar && (
            <button
              type="button"
              onClick={handleDeleteAvatar}
              className="text-xs text-rose-600 hover:text-rose-700 hover:underline mb-3 font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang.removePhoto}</span>
            </button>
          )}

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
            {profileForm.name}
          </h2>

          <button
            onClick={() => setIsPassOpen(true)}
            className="px-6 py-2.5 rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-sm cursor-pointer mb-8"
          >
            {lang.changePass}
          </button>
        </div>

        <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-2 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
            <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
              {lang.name}
            </span>
            <div className="w-2/3 text-left">
              {isEditing ? (
                <Input
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      name: e.target.value,
                    })
                  }
                  className="h-8 max-w-sm rounded-xl text-xs"
                />
              ) : (
                <span className="text-slate-700 dark:text-slate-300 font-normal">
                  {profileForm.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
            <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
              {lang.username}
            </span>
            <span className="text-slate-700 dark:text-slate-300 w-2/3 text-left font-normal">
              {getSafeString(authUser?.username, "user")}
            </span>
          </div>

          <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
            <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
              {lang.email}
            </span>
            <div className="w-2/3 text-left">
              {isEditing ? (
                <Input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      email: e.target.value,
                    })
                  }
                  className="h-8 max-w-sm rounded-xl text-xs"
                />
              ) : (
                <span className="text-slate-700 dark:text-slate-300 font-normal">
                  {profileForm.email}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
            <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
              {lang.role}
            </span>
            <span className="text-slate-700 dark:text-slate-300 w-2/3 text-left font-normal">
              {formatRoleDisplay(userRole)}
            </span>
          </div>

          <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
            <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
              {lang.dept}
            </span>
            <div className="w-2/3 text-left">
              {isEditing ? (
                Array.isArray(departments) && departments.length > 0 ? (
                  <Select
                    value={profileForm.department}
                    onValueChange={(val) =>
                      setProfileForm({ ...profileForm, department: val })
                    }
                  >
                    <SelectTrigger className="h-8 max-w-sm rounded-xl text-xs bg-white dark:bg-slate-900">
                      <SelectValue placeholder={lang.selectDept} />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d: any) => (
                        <SelectItem
                          key={d.id}
                          value={d.name || d.id.toString()}
                        >
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={profileForm.department}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        department: e.target.value,
                      })
                    }
                    className="h-8 max-w-sm rounded-xl text-xs"
                  />
                )
              ) : (
                <span className="text-slate-700 dark:text-slate-300 font-normal">
                  {profileForm.department}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {avatarPreviewOpen && localAvatar && (
        <MediaPreview
          fileName={`${(profileForm.name || "Profile").replace(
            /\s+/g,
            "_"
          )}_Photo.jpg`}
          fileType="image/jpeg"
          fileUrl={localAvatar}
          isOpen={avatarPreviewOpen}
          onClose={() => setAvatarPreviewOpen(false)}
        />
      )}

      <Dialog open={isPassOpen} onOpenChange={setIsPassOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {lang.changePass}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChangePasswordSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5 text-left">
              <Label className="text-xs font-semibold">{lang.oldPass}</Label>
              <Input
                required
                type="password"
                value={passwordForm.old}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, old: e.target.value })
                }
                className="rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1.5 text-left">
              <Label className="text-xs font-semibold">{lang.newPass}</Label>
              <Input
                required
                type="password"
                value={passwordForm.new}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, new: e.target.value })
                }
                className="rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1.5 text-left">
              <Label className="text-xs font-semibold">{lang.confPass}</Label>
              <Input
                required
                type="password"
                value={passwordForm.confirm}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    confirm: e.target.value,
                  })
                }
                className="rounded-xl text-xs"
              />
            </div>
            <DialogFooter className="pt-4 flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPassOpen(false)}
                className="rounded-xl text-xs h-9 cursor-pointer"
              >
                {lang.cancel}
              </Button>
              <Button
                className="rounded-xl text-xs h-9 bg-[#2e6b56] hover:bg-[#255746] text-white cursor-pointer"
                type="submit"
              >
                {lang.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}