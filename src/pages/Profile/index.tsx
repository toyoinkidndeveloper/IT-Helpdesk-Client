import React, { useState, useEffect, useRef, useCallback } from "react";
import Layout from "@/components/layout/layout";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { motion } from "framer-motion";
import ChangePasswordModal from "./components/ChangePasswordModal";
import { useLanguage } from "@/context/LanguageContext";
import {
  getAccountAvatarKey,
  getAccountProfileDataKey,
} from "@/components/layout/profile";
import { asyncGetDepartmentsActionCreator } from "@/store/departments/action";
import { getUserDetail, updateUser } from "@/services/api/users";
import { MediaPreview } from "@/pages/Portal/components/chat/MediaPreview";
import { Camera, Trash2, Edit3, Check, X, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notify } from "@/lib/toast";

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

export default function Profile() {
  const dispatch = useAppDispatch();
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";

  const authUser = useAppSelector((state: any) => state.authUser?.user);
  const departmentsState = useAppSelector((state: any) => state.departments);
  const departments = Array.isArray(departmentsState)
    ? departmentsState
    : Array.isArray(departmentsState?.departments)
    ? departmentsState.departments
    : [];

  const avatarStorageKey = getAccountAvatarKey(authUser);
  const profileStorageKey = getAccountProfileDataKey(authUser);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const authUserRef = useRef<any>(authUser);
  authUserRef.current = authUser;

  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] =
    useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    const key = getAccountAvatarKey(authUser);
    const saved = key ? localStorage.getItem(key) : null;
    return (
      saved ||
      authUser?.avatar ||
      authUser?.photoUrl ||
      authUser?.profilePhoto ||
      null
    );
  });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);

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

  const getDefaultProfile = useCallback(
    (userObj: any = authUserRef.current) => ({
      name: userObj?.fullName || userObj?.name || "Admin",
      email: userObj?.email || "it@toyoink.co.id",
      department: extractDepartmentName(userObj),
    }),
    [extractDepartmentName]
  );

  const [profileForm, setProfileForm] = useState(() =>
    getDefaultProfile(authUser)
  );

  useEffect(() => {
    dispatch(asyncGetDepartmentsActionCreator(1, 100, ""));
  }, [dispatch]);

  // Sinkronisasi awal dari database saat akun dimuat tanpa menimpa foto lokal yang sudah tersimpan
  const syncAdminProfileFromDb = useCallback(async () => {
    const currentUser = authUserRef.current;
    if (!currentUser?.id || isEditing) return;

    try {
      const fresh = await getUserDetail(currentUser.id);
      if (!fresh || !fresh.id) return;

      const resolvedDept = extractDepartmentName(fresh);
      const resolvedName =
        fresh.fullName || fresh.name || currentUser.fullName || "Admin";
      const resolvedEmail = fresh.email ?? currentUser.email ?? "";

      const key = getAccountAvatarKey(currentUser);
      const savedLocalAvatar = key ? localStorage.getItem(key) : null;
      const serverAvatar =
        fresh.avatar || fresh.photoUrl || fresh.profilePhoto || null;
      const resolvedAvatar =
        serverAvatar ||
        savedLocalAvatar ||
        currentUser.avatar ||
        currentUser.photoUrl ||
        null;

      const syncedForm = {
        name: resolvedName,
        email: resolvedEmail,
        department: resolvedDept,
      };

      setProfileForm(syncedForm);
      setAvatarUrl(resolvedAvatar);

      const profKey = getAccountProfileDataKey(currentUser);
      if (profKey) {
        localStorage.setItem(profKey, JSON.stringify(syncedForm));
      }

      if (key && resolvedAvatar) {
        try {
          localStorage.setItem(key, resolvedAvatar);
        } catch {
          // Abaikan jika melebihi kuota storage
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
  }, [isEditing, extractDepartmentName, dispatch]);

  useEffect(() => {
    if (!authUser) {
      setAvatarUrl(null);
      return;
    }

    const savedAvatar = avatarStorageKey
      ? localStorage.getItem(avatarStorageKey)
      : null;
    const fromAuth =
      authUser?.avatar ||
      authUser?.photoUrl ||
      authUser?.profilePhoto ||
      null;

    setAvatarUrl(savedAvatar || fromAuth || null);

    if (profileStorageKey) {
      try {
        const rawSaved = localStorage.getItem(profileStorageKey);
        if (rawSaved && !authUser.fullName) {
          setProfileForm(JSON.parse(rawSaved));
        } else {
          setProfileForm(getDefaultProfile(authUser));
        }
      } catch {
        setProfileForm(getDefaultProfile(authUser));
      }
    } else {
      setProfileForm(getDefaultProfile(authUser));
    }
  }, [authUser?.id, avatarStorageKey, profileStorageKey, getDefaultProfile]);

  useEffect(() => {
    if (authUser?.id) {
      syncAdminProfileFromDb();
    }
  }, [authUser?.id, syncAdminProfileFromDb]);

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

  const labels = {
    en: {
      home: "Home",
      profile: "Profile",
      editProfile: "Edit Profile",
      save: "Save Changes",
      saving: "Saving...",
      cancel: "Cancel",
      saveSuccess: "Profile updated permanently",
      changePass: "Change Password",
      viewPhoto: "View Photo",
      removePhoto: "Remove Photo",
      changePhoto: "Change Photo",
      photoUpdated: "Profile photo updated",
      photoRemoved: "Profile photo removed",
      selectDept: "Select Department",
      name: "Name",
      username: "Username",
      email: "Email",
      role: "Role",
      dept: "Department",
    },
    id: {
      home: "Beranda",
      profile: "Profil",
      editProfile: "Edit Profil",
      save: "Simpan Perubahan",
      saving: "Menyimpan...",
      cancel: "Batal",
      saveSuccess: "Profil berhasil diperbarui secara permanen",
      changePass: "Ubah Kata Sandi",
      viewPhoto: "Lihat Foto",
      removePhoto: "Hapus Foto",
      changePhoto: "Ganti Foto",
      photoUpdated: "Foto profil berhasil diperbarui",
      photoRemoved: "Foto profil berhasil dihapus",
      selectDept: "Pilih Departemen",
      name: "Nama",
      username: "Nama Pengguna",
      email: "Email",
      role: "Peran / Otoritas",
      dept: "Departemen",
    },
    ja: {
      home: "ホーム",
      profile: "プロフィール",
      editProfile: "プロフィールを編集",
      save: "変更を保存",
      saving: "保存中...",
      cancel: "キャンセル",
      saveSuccess: "プロフィールが完全に更新されました",
      changePass: "パスワード変更",
      viewPhoto: "写真を表示",
      removePhoto: "写真を削除",
      changePhoto: "写真を変更",
      photoUpdated: "プロフィール写真を更新しました",
      photoRemoved: "プロフィール写真を削除しました",
      selectDept: "部署を選択",
      name: "名前",
      username: "ユーザー名",
      email: "メールアドレス",
      role: "役割",
      dept: "部署",
    },
  }[activeLang];

  const getInitial = (name: string) =>
    name ? name.charAt(0).toUpperCase() : "U";

  const handleAvatarClick = () => {
    if (!avatarUrl) {
      fileInputRef.current?.click();
      return;
    }
    setAvatarMenuOpen((prev) => !prev);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await compressImageToDataUrl(file, 256);
      setAvatarUrl(base64);

      if (avatarStorageKey) {
        try {
          localStorage.setItem(avatarStorageKey, base64);
        } catch {
          // Tetap simpan di state & database jika melebihi kuota localStorage
        }
      }

      if (authUser?.id) {
        await updateUser(String(authUser.id), {
          avatar: base64,
        } as any).catch(() => {});
      }

      dispatch({
        type: "SET_AUTH_USER",
        payload: { ...authUser, avatar: base64, photoUrl: base64 },
      });

      window.dispatchEvent(new Event("profile-avatar-updated"));
      window.dispatchEvent(new Event("tickets-updated"));
      window.dispatchEvent(new Event("chat-messages-updated"));
      notify.success(labels.photoUpdated);
    } catch (err: any) {
      notify.error(err?.message || "Gagal memproses foto profil");
    } finally {
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    setAvatarMenuOpen(false);
    if (avatarStorageKey) {
      localStorage.removeItem(avatarStorageKey);
    }
    setAvatarUrl(null);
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
    notify.success(labels.photoRemoved);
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
      avatarUrl ||
      (avatarStorageKey ? localStorage.getItem(avatarStorageKey) : null) ||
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

      if (profileStorageKey) {
        localStorage.setItem(profileStorageKey, JSON.stringify(dataToSave));
      }

      if (avatarStorageKey && currentAvatar) {
        try {
          localStorage.setItem(avatarStorageKey, currentAvatar);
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
      notify.success(labels.saveSuccess);
    } finally {
      setSaving(false);
    }
  };

  const displayRole = (
    authUser?.role?.name ||
    authUser?.role ||
    "ADMIN"
  )
    .toString()
    .toUpperCase();

  return (
    <Layout title={labels.profile}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="w-full max-w-4xl mx-auto px-4 py-6 font-sans">
          <div className="flex justify-end mb-4">
            {!isEditing ? (
              <Button
                onClick={() => setIsEditing(true)}
                size="sm"
                className="rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white text-xs font-semibold px-4 h-8 gap-1.5 shadow-sm cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {labels.editProfile}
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
                  <X className="h-3.5 w-3.5" /> {labels.cancel}
                </Button>
                <Button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  size="sm"
                  className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-8 px-3 gap-1 shadow-sm cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />{" "}
                  {saving ? labels.saving : labels.save}
                </Button>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-800 p-8 sm:p-12 text-slate-800 dark:text-slate-100">
            <div className="flex flex-col items-center justify-center text-center">
              {/* AVATAR DENGAN MENU LIHAT FOTO / GANTI FOTO */}
              <div
                ref={avatarMenuRef}
                className="relative inline-flex flex-col items-center mb-3 select-none"
              >
                <div
                  onClick={handleAvatarClick}
                  title={
                    avatarUrl
                      ? `${labels.viewPhoto} / ${labels.changePhoto}`
                      : labels.changePhoto
                  }
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden flex items-center justify-center bg-emerald-700 text-white font-bold text-3xl shadow-md border-2 border-white dark:border-slate-800 cursor-pointer relative group transition-transform hover:scale-[1.02]"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={profileForm.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{getInitial(profileForm.name)}</span>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="w-6 h-6 text-white" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAvatarClick}
                  aria-label={labels.changePhoto}
                  className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white border-2 border-white dark:border-slate-900 shadow-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>

                {avatarMenuOpen && avatarUrl && (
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
                      <span>{labels.viewPhoto}</span>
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
                      <span>{labels.changePhoto}</span>
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 mb-3 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{labels.removePhoto}</span>
                </button>
              )}

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                {profileForm.name}
              </h2>

              <button
                onClick={() => setIsChangePasswordModalOpen(true)}
                className="px-6 py-2.5 rounded-full bg-[#2e6b56] hover:bg-[#255746] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-sm cursor-pointer mb-8"
              >
                {labels.changePass}
              </button>
            </div>

            <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
                  {labels.name}
                </span>
                <div className="w-2/3 text-left">
                  {isEditing ? (
                    <Input
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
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

              <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
                  {labels.username}
                </span>
                <span className="text-slate-700 dark:text-slate-300 w-2/3 text-left font-normal">
                  {authUser?.username || "admin"}
                </span>
              </div>

              <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
                  {labels.email}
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

              <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
                  {labels.role}
                </span>
                <span className="text-slate-700 dark:text-slate-300 w-2/3 text-left font-normal">
                  {displayRole === "SUPERADMIN" ? "SUPER ADMIN" : displayRole}
                </span>
              </div>

              <div className="flex items-center justify-between py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-300 w-1/3 text-left">
                  {labels.dept}
                </span>
                <div className="w-2/3 text-left">
                  {isEditing ? (
                    Array.isArray(departments) && departments.length > 0 ? (
                      <Select
                        value={profileForm.department}
                        onValueChange={(val) =>
                          setProfileForm({
                            ...profileForm,
                            department: val,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 max-w-sm rounded-xl text-xs bg-white dark:bg-slate-900">
                          <SelectValue placeholder={labels.selectDept} />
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
        </div>
      </motion.div>

      {/* PREVIEW FOTO PROFIL FULL SCREEN */}
      {avatarPreviewOpen && avatarUrl && (
        <MediaPreview
          isOpen={avatarPreviewOpen}
          fileUrl={avatarUrl}
          fileName={`${(profileForm.name || "Profile").replace(
            /\s+/g,
            "_"
          )}_Photo.jpg`}
          fileType="image/jpeg"
          onClose={() => setAvatarPreviewOpen(false)}
        />
      )}

      <ChangePasswordModal
        open={isChangePasswordModalOpen}
        onOpenChange={setIsChangePasswordModalOpen}
      />
    </Layout>
  );
}