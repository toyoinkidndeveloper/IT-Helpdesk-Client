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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Pencil, Trash2, Plus, Download } from "lucide-react";
import type { AppDispatch, RootState } from "@/store";
import {
  asyncGetRolesActionCreator,
  asyncDeleteRoleActionCreator,
} from "@/store/roles/action";
import Pagination from "@/components/common/Pagination";
import Search from "../../components/common/Search";
import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../../components/common/confirm-dialog";
import { useLanguage } from "@/context/LanguageContext";
import { exportToExcel, formatExportDateField } from "@/utils/exportToExcel";

const rolesExportDict = {
  id: {
    reportTitle: "LAPORAN MASTER DATA PERAN & HAK AKSES IT HELPDESK",
    fileName: "Laporan_Data_Peran",
    exportExcel: "Ekspor Excel",
    description: "Kelola daftar peran dan hak akses pengguna dalam sistem.",
    no: "No",
    roleId: "ID Peran",
    createdAt: "Tanggal Dibuat",
    updatedAt: "Terakhir Diperbarui",
    searchFilter: "Kata kunci pencarian",
  },
  en: {
    reportTitle: "IT HELPDESK ROLES & PERMISSIONS REPORT",
    fileName: "Roles_Data_Report",
    exportExcel: "Export Excel",
    description: "Manage system user roles and access permissions.",
    no: "No",
    roleId: "Role ID",
    createdAt: "Created At",
    updatedAt: "Updated At",
    searchFilter: "Search keyword",
  },
  ja: {
    reportTitle: "ITヘルプデスク 役割・権限マスター一覧レポート",
    fileName: "役割一覧レポート",
    exportExcel: "Excel出力",
    description: "システム内のすべての役割と権限のリスト",
    no: "番号",
    roleId: "役割ID",
    createdAt: "作成日時",
    updatedAt: "更新日時",
    searchFilter: "検索キーワード",
  },
};

export default function Roles() {
  const { language, t } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const exDict = rolesExportDict[currentLang] || rolesExportDict.en;
  const authUser = useSelector((state: RootState) => state.authUser?.user);

  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(100);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<number | string | undefined>(
    undefined
  );
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { roles, pagination, loading } = useSelector(
    (state: RootState) => state.roles
  );

  useEffect(() => {
    dispatch(asyncGetRolesActionCreator({ page, limit, search }));
  }, [dispatch, page, limit, search]);

  const handlePageChange = (page: number) => {
    setPage(page);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteOpen(open);
  };

  const handleDeleteIdChange = (id: string | number | undefined) => {
    setDeleteId(id);
    setDeleteOpen(true);
  };

  const handleDeleteRole = () => {
    if (deleteId) {
      dispatch(asyncDeleteRoleActionCreator(deleteId)).then(() => {
        setDeleteOpen(false);
        dispatch(asyncGetRolesActionCreator({ page, limit, search }));
      });
    }
  };

  const handleExportExcel = () => {
    const dataToExport = roles.map((role: any, index: number) => ({
      no: (page - 1) * limit + index + 1,
      roleId: role.id ?? "-",
      name: role.name,
      description: role.description || "-",
      permissions: role._count?.permissions || 0,
      users: role._count?.users || 0,
      createdAt: formatExportDateField(role.createdAt, currentLang),
      updatedAt: formatExportDateField(role.updatedAt, currentLang),
    }));

    const columns = [
      { header: exDict.no, key: "no", width: 8 },
      { header: exDict.roleId, key: "roleId", width: 14 },
      { header: t("roles.columns.name"), key: "name", width: 28 },
      { header: t("roles.columns.description"), key: "description", width: 40 },
      { header: t("roles.columns.permissions"), key: "permissions", width: 16 },
      { header: t("roles.columns.users"), key: "users", width: 16 },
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
      filterInfo: search.trim()
        ? `${exDict.searchFilter}: "${search.trim()}"`
        : undefined,
    });
  };

  return (
    <Layout title={t("sidebar.roles")}>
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
                {t("roles.management")}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {exDict.description}
              </CardDescription>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="w-full sm:max-w-md">
                <Search
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t("roles.search")}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 px-4 rounded-xl border-emerald-600 dark:border-emerald-500/70 bg-white dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 hover:text-emerald-700 dark:hover:text-emerald-200 font-semibold text-xs cursor-pointer transition-colors"
                  onClick={handleExportExcel}
                  disabled={roles.length === 0}
                >
                  <Download className="mr-2 w-4 h-4" />
                  {exDict.exportExcel}
                </Button>

                <Button
                  type="button"
                  onClick={() => navigate("/roles/create")}
                  style={{ color: "#ffffff" }}
                  className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-xs cursor-pointer"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  {t("roles.addRole")}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-0 pb-0">
            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-600 hover:bg-blue-600 border-none">
                    <TableHead className="text-white font-semibold w-14">
                      {exDict.no}
                    </TableHead>
                    <TableHead className="text-white font-semibold">
                      {t("roles.columns.name")}
                    </TableHead>
                    <TableHead className="text-white font-semibold">
                      {t("roles.columns.description")}
                    </TableHead>
                    <TableHead className="text-white font-semibold text-center">
                      {t("roles.columns.permissions")}
                    </TableHead>
                    <TableHead className="text-white font-semibold text-center">
                      {t("roles.columns.users")}
                    </TableHead>
                    <TableHead className="text-white font-semibold text-center w-32">
                      {t("roles.columns.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center h-28 text-sm text-slate-500"
                      >
                        {t("roles.loading")}
                      </TableCell>
                    </TableRow>
                  ) : roles.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center h-24 text-sm text-muted-foreground"
                      >
                        {t("roles.noRoles")}
                      </TableCell>
                    </TableRow>
                  ) : (
                    roles.map((role, index) => (
                      <TableRow
                        key={role.id}
                        className="border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <TableCell className="font-medium text-slate-600 dark:text-slate-300">
                          {(page - 1) * limit + index + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                          {role.name}
                        </TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-300">
                          {role.description || (
                            <span className="text-muted-foreground italic">
                              {t("roles.noDescription")}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 font-semibold">
                            {role._count?.permissions || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 font-semibold">
                            {role._count?.users || 0}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-center items-center gap-1.5">
                            <Button
                              title={t("roles.actions.view")}
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer transition-colors"
                              onClick={() =>
                                navigate(`/roles/detail/${role.id}`)
                              }
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              title={t("roles.actions.edit")}
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer transition-colors"
                              onClick={() =>
                                navigate(`/roles/update/${role.id}`)
                              }
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              title={t("roles.actions.delete")}
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-red-200/80 dark:border-red-800/60 bg-red-50/50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white hover:border-red-600 cursor-pointer transition-colors"
                              onClick={() => handleDeleteIdChange(role.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {pagination && (
          <div className="mt-4 flex justify-end">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              limit={limit}
              limitChange={handleLimitChange}
            />
          </div>
        )}
      </motion.div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={handleDeleteOpenChange}
        onYes={handleDeleteRole}
        title={t("roles.deleteConfirm.title")}
        description={t("roles.deleteConfirm.description")}
        yesText={t("roles.deleteConfirm.yes")}
        noText={t("roles.deleteConfirm.no")}
      />
    </Layout>
  );
}