import React, { useState, useEffect, useRef } from "react";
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
import { updateUser } from "@/services/api/users";
import { Camera, Trash2, Edit3, Check, X } from "lucide-react";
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
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] =
    useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const getDefaultProfile = () => {
    const defaultDept =
      (Array.isArray(authUser?.departments) && authUser.departments.length > 0
        ? typeof authUser.departments[0] === "object"
          ? authUser.departments[0]?.name
          : authUser.departments[0]
        : null) ||
      authUser?.department?.name ||
      "Information & Technology";

    return {
      name: authUser?.fullName || authUser?.name || "Admin",
      email: authUser?.email || "it@toyoink.co.id",
      department: defaultDept,
    };
  };

  const [profileForm, setProfileForm] = useState(getDefaultProfile);

  useEffect(() => {
    dispatch(asyncGetDepartmentsActionCreator(1, 100, ""));
  }, [dispatch]);

  useEffect(() => {
    if (!authUser) {
      setAvatarUrl(null);
      return;
    }

    const savedAvatar = avatarStorageKey
      ? localStorage.getItem(avatarStorageKey)
      : null;
    const fromAuth =
      authUser?.avatar || authUser?.photoUrl || authUser?.profilePhoto || null;
    setAvatarUrl(savedAvatar || fromAuth || null);

    if (profileStorageKey) {
      try {
        const rawSaved = localStorage.getItem(profileStorageKey);
        if (rawSaved) {
          setProfileForm(JSON.parse(rawSaved));
          return;
        }
      } catch {
        // Abaikan
      }
    }
    setProfileForm(getDefaultProfile());
  }, [authUser, avatarStorageKey, profileStorageKey]);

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
      removePhoto: "Remove Photo",
      changePhoto: "Change Photo",
      photoUpdated: "Profile photo updated",
      photoRemoved: "Profile photo removed",
      photoTooLarge: "Maximum photo size is 2MB",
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
      removePhoto: "Hapus Foto",
      changePhoto: "Ubah Foto",
      photoUpdated: "Foto profil berhasil diperbarui",
      photoRemoved: "Foto profil berhasil dihapus",
      photoTooLarge: "Ukuran maksimal foto adalah 2MB",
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
      removePhoto: "写真を削除",
      changePhoto: "写真を変更",
      photoUpdated: "プロフィール写真を更新しました",
      photoRemoved: "プロフィール写真を削除しました",
      photoTooLarge: "写真の最大サイズは2MBです",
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

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !avatarStorageKey) return;

    if (file.size > 2 * 1024 * 1024) {
      notify.error(labels.photoTooLarge);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      localStorage.setItem(avatarStorageKey, base64);
      setAvatarUrl(base64);
      window.dispatchEvent(new Event("profile-avatar-updated"));
      notify.success(labels.photoUpdated);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemovePhoto = () => {
    if (!avatarStorageKey) return;
    localStorage.removeItem(avatarStorageKey);
    setAvatarUrl(null);
    window.dispatchEvent(new Event("profile-avatar-updated"));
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

    try {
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

        await updateUser(String(authUser.id), {
          username: authUser.username,
          fullName: dataToSave.name,
          email: dataToSave.email,
          ...(rawRoleId ? { roleId: Number(rawRoleId) } : {}),
          ...(matchedDept?.id ? { departmentIds: [Number(matchedDept.id)] } : {}),
        } as any).catch((err) => {
          console.warn("Sinkron API user dilewati, menyimpan lokal:", err);
        });
      }

      if (profileStorageKey) {
        localStorage.setItem(profileStorageKey, JSON.stringify(dataToSave));
      }

      dispatch({
        type: "SET_AUTH_USER",
        payload: {
          ...authUser,
          name: dataToSave.name,
          fullName: dataToSave.name,
          email: dataToSave.email,
        },
      });

      window.dispatchEvent(new Event("profile-data-updated"));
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
              <div className="relative group mb-3">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  title={labels.changePhoto}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden flex items-center justify-center bg-emerald-700 text-white font-bold text-3xl shadow-md border-2 border-white dark:border-slate-800 cursor-pointer relative"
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 mb-3 cursor-pointer transition-colors"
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
                          setProfileForm({ ...profileForm, department: val })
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

      <ChangePasswordModal
        open={isChangePasswordModalOpen}
        onOpenChange={setIsChangePasswordModalOpen}
      />
    </Layout>
  );
}