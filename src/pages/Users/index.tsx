import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import Layout from "@/components/layout/layout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RootState, AppDispatch } from "@/store";
import PaginationComponent from "../../components/common/Pagination";
import { Edit, Eye, Key, Trash, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Search from "@/components/common/Search";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AsyncGetUserDetailActionCreator,
  AsyncGetAllUsersActionCreator,
  AsyncDeleteUserActionCreator,
} from "@/store/users/action";
import ConfirmDialog from "@/components/common/confirm-dialog";
import ResetPassword from "./components/reset-password";
import { useLanguage } from "@/context/LanguageContext";
import { exportToExcel, formatExportDateField } from "@/utils/exportToExcel";

const usersExportDict = {
  id: {
    reportTitle: "LAPORAN DATA PENGGUNA SISTEM IT HELPDESK",
    fileName: "Laporan_Data_Pengguna",
    exportExcel: "Ekspor Excel",
    userId: "ID Pengguna",
    username: "Username",
    department: "Departemen",
    status: "Status Akun",
    active: "Aktif",
    inactive: "Nonaktif",
    createdAt: "Tanggal Dibuat",
    updatedAt: "Terakhir Diperbarui",
    searchFilter: "Kata kunci pencarian",
  },
  en: {
    reportTitle: "IT HELPDESK SYSTEM USERS REPORT",
    fileName: "Users_Data_Report",
    exportExcel: "Export Excel",
    userId: "User ID",
    username: "Username",
    department: "Department",
    status: "Account Status",
    active: "Active",
    inactive: "Inactive",
    createdAt: "Created At",
    updatedAt: "Updated At",
    searchFilter: "Search keyword",
  },
  ja: {
    reportTitle: "ITヘルプデスク ユーザー一覧レポート",
    fileName: "ユーザー一覧レポート",
    exportExcel: "Excel出力",
    userId: "ユーザーID",
    username: "ユーザー名",
    department: "部署",
    status: "アカウント状態",
    active: "有効",
    inactive: "無効",
    createdAt: "作成日時",
    updatedAt: "更新日時",
    searchFilter: "検索キーワード",
  },
};

export default function Users() {
  const { language, t } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const exDict = usersExportDict[currentLang] || usersExportDict.en;

  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const authUser = useSelector((state: RootState) => state.authUser?.user);
  const { users = [], pagination, loading } = useSelector(
    (state: RootState) => state.users || ({} as any)
  );
  const safeUsers = Array.isArray(users) ? users : [];

  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(100);
  const [searchQuery, setSearchQuery] = useState("");
  const [id, setId] = useState<number | string>("");
  const [openResetPassword, setOpenResetPassword] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search");

  useEffect(() => {
    dispatch(
      AsyncGetAllUsersActionCreator(currentPage, limit, searchQuery) as any
    );
  }, [dispatch, currentPage, limit, searchQuery]);

  useEffect(() => {
    setSearchQuery(search || "");
  }, [search]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setCurrentPage(1);
  };

  const handleUpdateUser = (userId: number) => {
    dispatch(AsyncGetUserDetailActionCreator(userId) as any);
    navigate(`/users/update/${userId}`);
  };

  const handleViewUser = (userId: number) => {
    dispatch(AsyncGetUserDetailActionCreator(userId) as any);
    navigate(`/users/detail/${userId}`);
  };

  const handleDeleteUser = () => {
    dispatch(AsyncDeleteUserActionCreator(id) as any);
    setOpen(false);
    setId("");
  };

  const getRoleDisplayName = (user: any) => {
    if (!user?.role) return "-";
    if (typeof user.role === "string") return user.role;
    return user.role.name || "-";
  };

  const getDepartmentDisplayName = (user: any) => {
    if (!user?.department) return "-";
    if (typeof user.department === "string") return user.department;
    return user.department.name || "-";
  };

  const handleExportExcel = () => {
    const dataToExport = safeUsers.map((user: any, index: number) => ({
      no: (currentPage - 1) * limit + index + 1,
      userId: user.id ?? "-",
      fullName: user.fullName || user.name || user.username || "-",
      username: user.username || "-",
      position: user.position || "-",
      email: user.email || "-",
      department: getDepartmentDisplayName(user),
      role: getRoleDisplayName(user),
      status:
        user.isActive === false || user.status === "inactive"
          ? exDict.inactive
          : exDict.active,
      createdAt: formatExportDateField(user.createdAt, currentLang),
      updatedAt: formatExportDateField(user.updatedAt, currentLang),
    }));

    const columns = [
      { header: t("users.columns.no") || "No", key: "no", width: 8 },
      { header: exDict.userId, key: "userId", width: 14 },
      {
        header: t("users.columns.fullName") || "Full Name",
        key: "fullName",
        width: 28,
      },
      { header: exDict.username, key: "username", width: 20 },
      {
        header: t("users.columns.position") || "Position",
        key: "position",
        width: 22,
      },
      {
        header: t("users.columns.email") || "Email",
        key: "email",
        width: 30,
      },
      { header: exDict.department, key: "department", width: 22 },
      {
        header: t("users.columns.role") || "Role",
        key: "role",
        width: 18,
      },
      { header: exDict.status, key: "status", width: 18 },
      { header: exDict.createdAt, key: "createdAt", width: 22 },
      { header: exDict.updatedAt, key: "updatedAt", width: 22 },
    ];

    const exporterName =
      (authUser as any)?.fullName ||
      authUser?.username ||
      authUser?.email ||
      "System Admin";

    exportToExcel(dataToExport, columns, exDict.fileName, {
      reportTitle: exDict.reportTitle,
      language: currentLang,
      exportedBy: exporterName,
      filterInfo: searchQuery
        ? `${exDict.searchFilter}: "${searchQuery}"`
        : undefined,
    });
  };

  return (
    <Layout
      title={t("sidebar.users") || "Users"}
      items={[{ label: t("common.home") || "Home", href: "/dashboard" }]}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="container mx-auto space-y-4"
      >
        <Card className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <CardHeader className="px-0 pt-0 space-y-4">
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {t("sidebar.users") || "Users"}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t("users.description")}
              </CardDescription>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-between">
              <div className="w-full sm:max-w-md">
                <Search
                  value={searchQuery}
                  onChange={(e) => setSearchParams({ search: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 px-4 rounded-xl border-emerald-600 dark:border-emerald-500/70 bg-white dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 hover:text-emerald-700 dark:hover:text-emerald-200 font-semibold text-xs cursor-pointer transition-colors"
                  onClick={handleExportExcel}
                  disabled={safeUsers.length === 0}
                >
                  <Download className="mr-2 w-4 h-4" />
                  {exDict.exportExcel}
                </Button>
                <Link to="/users/create">
                  <Button
                    style={{ color: "#ffffff" }}
                    className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs cursor-pointer"
                  >
                    <Plus className="mr-1.5 w-4 h-4" />
                    {t("users.addUser")}
                  </Button>
                </Link>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-0 pb-0">
            {loading ? (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                {t("users.loading")}
              </div>
            ) : safeUsers.length === 0 ? (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                {t("users.noUsers")}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-blue-600 hover:bg-blue-600 border-none">
                      <TableHead className="text-white font-semibold w-14">
                        {t("users.columns.no")}
                      </TableHead>
                      <TableHead className="text-white font-semibold">
                        {t("users.columns.fullName")}
                      </TableHead>
                      <TableHead className="text-white font-semibold">
                        {t("users.columns.position")}
                      </TableHead>
                      <TableHead className="text-white font-semibold">
                        {t("users.columns.email")}
                      </TableHead>
                      <TableHead className="text-white font-semibold">
                        {t("users.columns.role")}
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center w-36">
                        {t("users.columns.actions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {safeUsers.map((user: any, index: number) => (
                      <TableRow
                        key={user.id}
                        className="border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50/40 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <TableCell className="font-medium text-slate-600 dark:text-slate-300">
                          {(currentPage - 1) * limit + index + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                          {user.fullName || user.username}
                        </TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-300">
                          {user.position || "-"}
                        </TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-300">
                          {user.email}
                        </TableCell>
                        <TableCell className="text-slate-700 dark:text-slate-200 font-medium">
                          {getRoleDisplayName(user)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1.5 items-center justify-center">
                            <Button
                              onClick={() => handleViewUser(user.id)}
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white cursor-pointer transition-colors"
                              title={t("users.actions.view")}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              onClick={() => handleUpdateUser(user.id)}
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white cursor-pointer transition-colors"
                              title={t("users.actions.update")}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              onClick={() => {
                                setId(user.id);
                                setOpenResetPassword(true);
                              }}
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-amber-200/80 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 hover:bg-amber-600 hover:text-white dark:hover:bg-amber-600 dark:hover:text-white cursor-pointer transition-colors"
                              title={t("users.actions.changePassword")}
                            >
                              <Key className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              onClick={() => {
                                setId(user.id);
                                setOpen(true);
                              }}
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-red-200/80 dark:border-red-800/70 bg-red-50/60 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 dark:hover:text-white cursor-pointer transition-colors"
                              title={t("users.actions.delete")}
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          {pagination && pagination.totalPages > 0 && (
            <PaginationComponent
              limit={limit}
              limitChange={handleLimitChange}
              currentPage={currentPage}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </div>

        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title={t("users.deleteConfirm.title")}
          description={t("users.deleteConfirm.description")}
          yesText={t("users.deleteConfirm.yes")}
          noText={t("users.deleteConfirm.no")}
          onYes={handleDeleteUser}
        />

        <ResetPassword
          id={id}
          isOpen={openResetPassword}
          onOpenChange={setOpenResetPassword}
        />
      </motion.div>
    </Layout>
  );
}