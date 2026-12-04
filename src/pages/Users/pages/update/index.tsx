import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  AsyncUpdateUserActionCreator,
  AsyncGetUserDetailActionCreator,
} from "@/store/users/action";
import { asyncGetDepartmentsActionCreator } from "@/store/departments/action";
import { asyncGetRolesActionCreator } from "@/store/roles/action";
import { useSelector } from "react-redux";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useEffect, useState, useCallback, useRef } from "react";
import { ArrowLeft, Check, ChevronsUpDown, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Layout from "@/components/layout/layout";
import { useNavigate, useParams } from "react-router-dom";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";

const updateUserDict = {
  id: {
    home: "Beranda",
    users: "Pengguna",
    pageTitle: "Perbarui Pengguna",
    backToUsers: "Kembali ke Daftar Pengguna",
    cardTitle: "Perbarui Data Pengguna",
    cardDescription: "Ubah informasi detail pengguna.",
    username: "Nama Pengguna (Username)",
    usernamePlaceholder: "Masukkan username",
    fullName: "Nama Lengkap",
    fullNamePlaceholder: "Masukkan nama lengkap",
    email: "Alamat Email",
    emailPlaceholder: "Masukkan alamat email",
    password: "Kata Sandi",
    passwordPlaceholder: "Kosongkan jika tidak ingin mengubah kata sandi",
    position: "Jabatan",
    positionPlaceholder: "cth. Manager, Staff, Supervisor",
    role: "Peran (Role)",
    selectRole: "Pilih peran...",
    searchRole: "Cari peran...",
    noRoleFound: "Peran tidak ditemukan.",
    departments: "Departemen",
    selectDepartments: "Pilih departemen...",
    departmentsSelected: "{count} departemen dipilih",
    searchDepartment: "Cari departemen...",
    noDepartmentFound: "Departemen tidak ditemukan.",
    cancel: "Batal",
    submit: "Perbarui Pengguna",
  },
  en: {
    home: "Home",
    users: "Users",
    pageTitle: "Update User",
    backToUsers: "Back to Users",
    cardTitle: "Update User",
    cardDescription: "Update user information.",
    username: "Username",
    usernamePlaceholder: "Username",
    fullName: "Full Name",
    fullNamePlaceholder: "Full Name",
    email: "Email",
    emailPlaceholder: "Email",
    password: "Password",
    passwordPlaceholder: "Password",
    position: "Position",
    positionPlaceholder: "e.g. Manager, Staff, Supervisor",
    role: "Role",
    selectRole: "Select role...",
    searchRole: "Search role...",
    noRoleFound: "No role found.",
    departments: "Departments",
    selectDepartments: "Select departments...",
    departmentsSelected: "{count} department(s) selected",
    searchDepartment: "Search department...",
    noDepartmentFound: "No department found.",
    cancel: "Cancel",
    submit: "Update User",
  },
  ja: {
    home: "ホーム",
    users: "ユーザー",
    pageTitle: "ユーザー編集",
    backToUsers: "ユーザー一覧へ戻る",
    cardTitle: "ユーザー情報の編集",
    cardDescription: "ユーザー情報を更新します。",
    username: "ユーザー名",
    usernamePlaceholder: "ユーザー名を入力",
    fullName: "フルネーム",
    fullNamePlaceholder: "フルネームを入力",
    email: "メールアドレス",
    emailPlaceholder: "メールアドレスを入力",
    password: "パスワード",
    passwordPlaceholder: "変更する場合のみ入力",
    position: "役職",
    positionPlaceholder: "例：Manager, Staff, Supervisor",
    role: "役割",
    selectRole: "役割を選択...",
    searchRole: "役割を検索...",
    noRoleFound: "役割が見つかりません。",
    departments: "部署",
    selectDepartments: "部署を選択...",
    departmentsSelected: "{count} 件の部署を選択中",
    searchDepartment: "部署を検索...",
    noDepartmentFound: "部署が見つかりません。",
    cancel: "キャンセル",
    submit: "ユーザーを更新",
  },
};

export default function UpdateUser() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const tx = updateUserDict[currentLang] || updateUserDict.en;

  const { usersDetail } = useSelector((state: any) => state.users || {});
  const { departments = [] } = useSelector(
    (state: any) => state.departments || {}
  );
  const { roles = [] } = useSelector((state: any) => state.roles || {});

  const safeDepartments = Array.isArray(departments) ? departments : [];
  const safeRoles = Array.isArray(roles) ? roles : [];

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [departmentIds, setDepartmentIds] = useState<number[]>([]);
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<number | null>(null);
  const [position, setPosition] = useState("");

  useEffect(() => {
    if (!id) return;
    dispatch(AsyncGetUserDetailActionCreator(Number(id)) as any);
  }, [dispatch, id]);

  useEffect(() => {
    if (usersDetail) {
      setUsername(usersDetail.username || "");
      setFullName(usersDetail.fullName || "");
      setEmail(usersDetail.email || "");
      setPassword("");
      setPosition(usersDetail.position || "");
      if (usersDetail.role && usersDetail.role.id) {
        setRoleId(usersDetail.role.id);
      }
      if (
        usersDetail.departments &&
        Array.isArray(usersDetail.departments)
      ) {
        const deptIds = usersDetail.departments
          .map((dept: any) => dept?.department?.id ?? dept?.id)
          .filter(Boolean);
        setDepartmentIds(deptIds);
      }
    }
  }, [usersDetail]);

  const [openPopovers, setOpenPopovers] = useState({
    department: false,
    role: false,
  });

  const [searchQueries, setSearchQueries] = useState({
    department: "",
    role: "",
  });

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchDepartments = useCallback(
    (searchQuery: string = "") => {
      dispatch(asyncGetDepartmentsActionCreator(1, 100, searchQuery) as any);
    },
    [dispatch]
  );

  const fetchRoles = useCallback(
    (searchQuery: string = "") => {
      dispatch(
        asyncGetRolesActionCreator({
          page: 1,
          limit: 100,
          search: searchQuery,
        }) as any
      );
    },
    [dispatch]
  );

  const handleSearchChange = (type: "department" | "role", value: string) => {
    setSearchQueries((prev) => ({
      ...prev,
      [type]: value,
    }));

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (type === "department") {
        fetchDepartments(value);
      } else {
        fetchRoles(value);
      }
    }, 300);
  };

  const handleDepartmentChange = (deptId: number) => {
    setDepartmentIds((prev) =>
      prev.includes(deptId)
        ? prev.filter((item) => item !== deptId)
        : [...prev, deptId]
    );
  };

  const removeDepartment = (deptId: number) => {
    setDepartmentIds((prev) => prev.filter((item) => item !== deptId));
  };

  const handleRoleChange = (selectedId: number) => {
    setRoleId(selectedId);
    setOpenPopovers((prev) => ({ ...prev, role: false }));
  };

  useEffect(() => {
    fetchDepartments("");
    fetchRoles("");
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [fetchDepartments, fetchRoles]);

  const handleSave = async () => {
    if (!id) return;

    const payload: any = {
      username: username.trim(),
      fullName: fullName.trim(),
      departmentIds,
      email: email.trim(),
      roleId,
      position: position.trim() || null,
    };

    if (password && password.trim() !== "") {
      payload.password = password;
    }

    try {
      const response: any = await dispatch(
        AsyncUpdateUserActionCreator(Number(id), payload) as any
      );
      if (response?.status === "success" || response?.success) {
        navigate("/users");
      }
    } catch (error) {
      console.error("Failed to update user:", error);
    }
  };

  const handleCancel = () => {
    navigate(-1);
  };

  const selectedRoleName =
    safeRoles.find((r: any) => r.id === roleId)?.name ||
    usersDetail?.role?.name ||
    tx.selectRole;

  return (
    <Layout
      title={tx.pageTitle}
      items={[
        {
          label: tx.home,
          href: "/",
        },
        {
          label: tx.users,
          href: "/users",
        },
      ]}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="mb-4 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 cursor-pointer"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {tx.backToUsers}
        </Button>

        <Card className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs rounded-xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {tx.cardTitle}
            </CardTitle>
            <CardDescription className="text-sm text-slate-500">
              {tx.cardDescription}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-6">
              <div className="grid gap-4">
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="username"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {tx.username}
                  </Label>
                  <Input
                    id="username"
                    placeholder={tx.usernamePlaceholder}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="fullName"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {tx.fullName}
                  </Label>
                  <Input
                    id="fullName"
                    placeholder={tx.fullNamePlaceholder}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {tx.email}
                  </Label>
                  <Input
                    id="email"
                    placeholder={tx.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="password"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {tx.password}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder={tx.passwordPlaceholder}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="position"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {tx.position}
                  </Label>
                  <Input
                    id="position"
                    placeholder={tx.positionPlaceholder}
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {tx.role}
                  </Label>
                  <Popover
                    open={openPopovers.role || false}
                    onOpenChange={(open) => {
                      setOpenPopovers((prev) => ({
                        ...prev,
                        role: open,
                      }));
                      if (!open) {
                        setSearchQueries((prev) => ({
                          ...prev,
                          role: "",
                        }));
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openPopovers.role || false}
                        className="w-full justify-between h-10 rounded-lg bg-[#eef4ff] hover:bg-[#e3ecff] dark:bg-blue-950/40 dark:hover:bg-blue-950/60 border border-[#dce7ff] dark:border-blue-800/60 text-blue-600 dark:text-blue-400 hover:text-blue-700 font-normal shadow-none cursor-pointer"
                      >
                        {roleId ? selectedRoleName : tx.selectRole}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder={tx.searchRole}
                          value={searchQueries.role || ""}
                          onValueChange={(value) =>
                            handleSearchChange("role", value)
                          }
                        />
                        <CommandList>
                          <CommandEmpty>{tx.noRoleFound}</CommandEmpty>
                          <CommandGroup>
                            {safeRoles.map((role: any) => (
                              <CommandItem
                                key={role.id}
                                value={`${role.name}`}
                                onSelect={() => handleRoleChange(role.id)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    roleId === role.id
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {role.name}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {role.description || "N/A"}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex flex-col gap-2">
                  <Label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {tx.departments}
                  </Label>
                  <Popover
                    open={openPopovers.department || false}
                    onOpenChange={(open) => {
                      setOpenPopovers((prev) => ({
                        ...prev,
                        department: open,
                      }));
                      if (!open) {
                        setSearchQueries((prev) => ({
                          ...prev,
                          department: "",
                        }));
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openPopovers.department || false}
                        className="w-full justify-between h-10 rounded-lg bg-[#eef4ff] hover:bg-[#e3ecff] dark:bg-blue-950/40 dark:hover:bg-blue-950/60 border border-[#dce7ff] dark:border-blue-800/60 text-blue-600 dark:text-blue-400 hover:text-blue-700 font-normal shadow-none cursor-pointer"
                      >
                        {departmentIds?.length > 0
                          ? tx.departmentsSelected.replace(
                              "{count}",
                              String(departmentIds.length)
                            )
                          : tx.selectDepartments}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder={tx.searchDepartment}
                          value={searchQueries.department || ""}
                          onValueChange={(value) =>
                            handleSearchChange("department", value)
                          }
                        />
                        <CommandList>
                          <CommandEmpty>{tx.noDepartmentFound}</CommandEmpty>
                          <CommandGroup>
                            {safeDepartments.map((department: any) => (
                              <CommandItem
                                key={department.id}
                                value={`${department.name}`}
                                onSelect={() =>
                                  handleDepartmentChange(department.id)
                                }
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    departmentIds?.includes(department.id)
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {department.name}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {department.departmentCode || "N/A"}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {departmentIds?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {departmentIds.map((deptId) => {
                        const dept =
                          safeDepartments.find((d: any) => d.id === deptId) ||
                          usersDetail?.departments?.find(
                            (d: any) => (d?.department?.id ?? d?.id) === deptId
                          )?.department;
                        return dept ? (
                          <Badge
                            key={deptId}
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-3 py-1 text-xs font-medium flex items-center gap-1.5 border-0"
                          >
                            {dept.name}
                            <button
                              type="button"
                              onClick={() => removeDepartment(deptId)}
                              className="rounded-full hover:bg-white/20 p-0.5 transition-colors"
                            >
                              <X className="h-3 w-3 cursor-pointer" />
                            </button>
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 rounded-lg cursor-pointer"
                >
                  {tx.cancel}
                </Button>
                <Button
                  onClick={handleSave}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
                >
                  {tx.submit}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}