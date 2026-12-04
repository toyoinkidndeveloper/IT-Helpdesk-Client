import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  Edit2,
  Trash2,
  Download,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search as SearchIcon,
} from "lucide-react";
import {
  getDepartments,
  deleteDepartment,
} from "@/services/api/departments";
import { notify } from "@/lib/toast";
import { exportToExcel, formatExportDateField } from "@/utils/exportToExcel";
import { useLanguage } from "@/context/LanguageContext";
import { getTranslation } from "@/translations";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";

interface Department {
  id: number | string;
  name: string;
  code?: string;
  departmentCode?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  usersCount?: number;
  status?: string;
}

const deptExportDict = {
  id: {
    reportTitle: "LAPORAN MASTER DATA DEPARTEMEN IT HELPDESK",
    fileName: "Laporan_Data_Departemen",
    exportExcel: "Ekspor Excel",
    deptId: "ID Departemen",
    createdAt: "Tanggal Dibuat",
    updatedAt: "Terakhir Diperbarui",
    searchFilter: "Kata kunci pencarian",
  },
  en: {
    reportTitle: "IT HELPDESK MASTER DEPARTMENTS REPORT",
    fileName: "Departments_Data_Report",
    exportExcel: "Export Excel",
    deptId: "Department ID",
    createdAt: "Created At",
    updatedAt: "Updated At",
    searchFilter: "Search keyword",
  },
  ja: {
    reportTitle: "ITヘルプデスク 部署マスター一覧レポート",
    fileName: "部署マスター一覧レポート",
    exportExcel: "Excel出力",
    deptId: "部署ID",
    createdAt: "作成日時",
    updatedAt: "更新日時",
    searchFilter: "検索キーワード",
  },
};

export default function Departments() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const exDict = deptExportDict[currentLang] || deptExportDict.en;
  const authUser = useAppSelector((state: RootState) => state.authUser?.user);

  const t = (key: string) => getTranslation(currentLang, key);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [filteredDepartments, setFilteredDepartments] = useState<Department[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState("100");

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res: any = await getDepartments(1, parseInt(limit, 10));
      if (res && Array.isArray(res.departments)) {
        setDepartments(res.departments);
      } else if (Array.isArray(res)) {
        setDepartments(res);
      } else {
        setDepartments([]);
      }
    } catch (error: any) {
      console.error(error);
      notify.error(error.message || "Failed to fetch departments from server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, [limit]);

  useEffect(() => {
    if (!search.trim()) {
      setFilteredDepartments(departments);
    } else {
      const lower = search.toLowerCase();
      const filtered = departments.filter(
        (dept) =>
          (dept.name && dept.name.toLowerCase().includes(lower)) ||
          (dept.code && dept.code.toLowerCase().includes(lower)) ||
          (dept.departmentCode &&
            dept.departmentCode.toLowerCase().includes(lower)) ||
          (dept.description && dept.description.toLowerCase().includes(lower))
      );
      setFilteredDepartments(filtered);
    }
  }, [departments, search]);

  const handleDelete = async (id: number | string) => {
    if (window.confirm(t("departments.deleteConfirm.description"))) {
      try {
        await deleteDepartment(id);
        notify.success("Department deleted successfully");
        fetchDepartments();
      } catch (error: any) {
        notify.error(error.message || "Failed to delete department");
      }
    }
  };

  const renderStatusLabel = (status?: string) => {
    const normalized = String(status || "active").toLowerCase();
    if (normalized === "active" || normalized === "aktif") {
      return t("departments.status.active");
    }
    if (normalized === "draft" || normalized === "nonaktif") {
      return t("departments.status.draft");
    }
    return status || t("departments.status.active");
  };

  const handleExportExcel = () => {
    const dataToExport = filteredDepartments.map((dept, index) => ({
      no: index + 1,
      deptId: dept.id ?? "-",
      name: dept.name,
      code: dept.code || dept.departmentCode || `DEP-${dept.id}`,
      description: dept.description || "-",
      usersCount: dept.usersCount || 0,
      status: renderStatusLabel(dept.status),
      createdAt: formatExportDateField(dept.createdAt, currentLang),
      updatedAt: formatExportDateField(dept.updatedAt, currentLang),
    }));

    const columns = [
      { header: t("departments.columns.no"), key: "no", width: 8 },
      { header: exDict.deptId, key: "deptId", width: 14 },
      {
        header: t("departments.columns.departmentName"),
        key: "name",
        width: 28,
      },
      {
        header: t("departments.columns.departmentCode"),
        key: "code",
        width: 18,
      },
      {
        header: t("departments.columns.description"),
        key: "description",
        width: 35,
      },
      {
        header: t("departments.columns.usersCount"),
        key: "usersCount",
        width: 16,
      },
      { header: t("departments.columns.status"), key: "status", width: 15 },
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
    <Layout title={t("departments.management")}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="container mx-auto p-4 sm:p-6 space-y-4"
      >
        {/* Main Card */}
        <Card className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <CardHeader className="px-0 pt-0 space-y-4">
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {t("sidebar.departments")}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t("departments.description")}
              </CardDescription>
            </div>

            {/* Toolbar: Search & Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-sm">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                <Input
                  type="text"
                  placeholder={t("documentList.searchPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportExcel}
                  disabled={filteredDepartments.length === 0}
                  className="h-9 px-4 rounded-xl border-emerald-600 dark:border-emerald-500/70 bg-white dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 hover:text-emerald-700 dark:hover:text-emerald-200 font-semibold text-xs cursor-pointer transition-colors"className="h-9 px-4 rounded-xl border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-950 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 font-semibold text-xs cursor-pointer"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {exDict.exportExcel}
                </Button>
                <Button
                  type="button"
                  style={{ color: "#ffffff" }}
                  onClick={() => navigate("/departments/create")}
                  className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs cursor-pointer"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  {t("departments.addDepartment")}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-0 pb-0">
            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-600 hover:bg-blue-600 border-none">
                    <TableHead className="font-semibold text-white w-14">
                      {t("departments.columns.no")}
                    </TableHead>
                    <TableHead className="font-semibold text-white">
                      {t("departments.columns.departmentName")}
                    </TableHead>
                    <TableHead className="font-semibold text-white">
                      {t("departments.columns.departmentCode")}
                    </TableHead>
                    <TableHead className="font-semibold text-white">
                      {t("departments.columns.description")}
                    </TableHead>
                    <TableHead className="font-semibold text-white text-center">
                      {t("departments.columns.usersCount")}
                    </TableHead>
                    <TableHead className="font-semibold text-white text-center">
                      {t("departments.columns.status")}
                    </TableHead>
                    <TableHead className="font-semibold text-white text-center w-32">
                      {t("departments.columns.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center h-28 text-sm text-slate-500 dark:text-slate-400"
                      >
                        {t("departments.loading")}
                      </TableCell>
                    </TableRow>
                  ) : filteredDepartments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center h-28 text-sm text-slate-500 dark:text-slate-400"
                      >
                        {t("departments.noDepartments")}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDepartments.map((dept, index) => {
                      const code =
                        dept.code || dept.departmentCode || `DEP-${dept.id}`;
                      const isInactive =
                        dept.status === "Nonaktif" ||
                        dept.status === "draft" ||
                        dept.status === "inactive";
                      return (
                        <TableRow
                          key={dept.id}
                          className="border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <TableCell className="font-medium text-slate-600 dark:text-slate-400">
                            {index + 1}
                          </TableCell>
                          <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                            {dept.name}
                          </TableCell>
                          <TableCell>
                            <Badge className="font-mono text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
                              {code}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-600 dark:text-slate-300 max-w-[260px] truncate">
                            {dept.description || "-"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 font-semibold">
                              {dept.usersCount || 0}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                                isInactive
                                  ? "bg-red-100 text-red-700 border-red-200/70 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800/60"
                                  : "bg-emerald-100 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60"
                              }`}
                            >
                              {renderStatusLabel(dept.status)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1.5">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={() =>
                                  navigate(`/departments/detail/${dept.id}`)
                                }
                                className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer transition-colors"
                                title={t("departments.actions.view")}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={() =>
                                  navigate(`/departments/update/${dept.id}`)
                                }
                                className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer transition-colors"
                                title={t("departments.actions.update")}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={() => handleDelete(dept.id)}
                                className="h-8 w-8 rounded-lg border-red-200/80 dark:border-red-800/60 bg-red-50/50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white hover:border-red-600 cursor-pointer transition-colors"
                                title={t("departments.actions.delete")}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row justify-end mt-5 text-sm text-slate-600 dark:text-slate-400 gap-4 items-center sm:gap-6">
              <div className="flex items-center gap-2">
                <span>{t("common.limit")}</span>
                <select
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="10">10</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  {t("common.previous")}
                </Button>
                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 rounded-lg font-semibold text-xs">
                  1
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                >
                  {t("common.next")}
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </Layout>
  );
}