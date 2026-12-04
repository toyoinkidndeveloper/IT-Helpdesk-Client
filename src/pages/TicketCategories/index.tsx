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
import { Edit, Plus, Trash, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import Search from "@/components/common/Search";
import ConfirmDialog from "@/components/common/confirm-dialog";
import { notify } from "@/lib/toast";
import {
  getTicketCategories,
  deleteTicketCategory,
  type TicketCategory,
} from "@/services/api/ticketCategories";
import { exportToExcel, formatExportDateField } from "@/utils/exportToExcel";
import { useLanguage } from "@/context/LanguageContext";
import { getTranslation } from "@/translations";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";

const indexFallbackTranslations = {
  en: {
    excelExport: "Export Excel",
    home: "Home",
    reportTitle: "IT HELPDESK TICKET CATEGORIES REPORT",
    fileName: "Ticket_Categories_Report",
    catId: "Category ID",
    subCount: "Sub-Categories Count",
    createdAt: "Created At",
    updatedAt: "Updated At",
    searchFilter: "Search keyword",
  },
  id: {
    excelExport: "Ekspor Excel",
    home: "Beranda",
    reportTitle: "LAPORAN MASTER DATA KATEGORI TIKET IT HELPDESK",
    fileName: "Laporan_Kategori_Tiket",
    catId: "ID Kategori",
    subCount: "Jumlah Sub-Kategori",
    createdAt: "Tanggal Dibuat",
    updatedAt: "Terakhir Diperbarui",
    searchFilter: "Kata kunci pencarian",
  },
  ja: {
    excelExport: "Excel出力",
    home: "ホーム",
    reportTitle: "ITヘルプデスク チケットカテゴリー一覧レポート",
    fileName: "チケットカテゴリー一覧レポート",
    catId: "カテゴリーID",
    subCount: "サブカテゴリー数",
    createdAt: "作成日時",
    updatedAt: "更新日時",
    searchFilter: "検索キーワード",
  },
};

function flattenChildrenNames(children: any[], prefix = ""): string[] {
  if (!Array.isArray(children) || children.length === 0) return [];
  const result: string[] = [];
  for (const child of children) {
    const label = prefix ? `${prefix} > ${child.name}` : child.name;
    result.push(label);
    if (Array.isArray(child.children) && child.children.length > 0) {
      result.push(...flattenChildrenNames(child.children, label));
    }
  }
  return result;
}

export default function TicketCategories() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "en" | "id" | "ja";
  const fb =
    indexFallbackTranslations[currentLang] || indexFallbackTranslations.en;
  const authUser = useAppSelector((state: RootState) => state.authUser?.user);

  const t = (key: string, fallback?: string) => {
    const val = getTranslation(currentLang, key);
    if (!val || val === key) {
      return fallback ?? key;
    }
    return val;
  };

  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | number>("");

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res: any = await getTicketCategories();
      if (res && Array.isArray(res.ticketCategories)) {
        setCategories(res.ticketCategories);
      } else if (Array.isArray(res)) {
        setCategories(res);
      } else {
        setCategories([]);
      }
    } catch (err: any) {
      console.error(err);
      notify.error(err.message || t("ticketCategories.loadListFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const filteredCategories = categories.filter((cat) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const matchMain =
      cat.name?.toLowerCase().includes(q) ||
      cat.description?.toLowerCase().includes(q);
    const matchChild = Array.isArray(cat.children)
      ? cat.children.some((c: any) => c.name?.toLowerCase().includes(q))
      : false;
    return matchMain || matchChild;
  });

  const handleDeleteCategory = async () => {
    try {
      await deleteTicketCategory(deleteId);
      notify.success(t("ticketCategories.deletedSuccess"));
      fetchCategories();
    } catch (err: any) {
      notify.error(err.message || t("ticketCategories.deleteFailed"));
    } finally {
      setDeleteOpen(false);
    }
  };

  const handleExportExcel = () => {
    const dataToExport = filteredCategories.map((cat: any, index) => {
      const flatSubs = flattenChildrenNames(cat.children || []);
      return {
        no: index + 1,
        catId: cat.id ?? "-",
        name: cat.name,
        description: cat.description || "-",
        subCategories: flatSubs.length > 0 ? flatSubs.join(", ") : "-",
        subCount: flatSubs.length,
        createdAt: formatExportDateField(cat.createdAt, currentLang),
        updatedAt: formatExportDateField(cat.updatedAt, currentLang),
      };
    });

    const columns = [
      { header: t("ticketCategories.columns.no"), key: "no", width: 8 },
      { header: fb.catId, key: "catId", width: 14 },
      { header: t("ticketCategories.columns.name"), key: "name", width: 28 },
      {
        header: t("ticketCategories.columns.description"),
        key: "description",
        width: 35,
      },
      {
        header: t("ticketCategories.columns.subCategories"),
        key: "subCategories",
        width: 40,
      },
      { header: fb.subCount, key: "subCount", width: 18 },
      { header: fb.createdAt, key: "createdAt", width: 22 },
      { header: fb.updatedAt, key: "updatedAt", width: 22 },
    ];

    const exporterName =
      (authUser as any)?.fullName ||
      authUser?.username ||
      authUser?.email ||
      "System Admin";

    exportToExcel(dataToExport, columns, fb.fileName, {
      reportTitle: fb.reportTitle,
      language: currentLang,
      exportedBy: exporterName,
      filterInfo: searchQuery.trim()
        ? `${fb.searchFilter}: "${searchQuery.trim()}"`
        : undefined,
    });
  };

  return (
    <Layout
      title={t("ticketCategories.title")}
      items={[
        { label: t("common.home", fb.home), href: "/dashboard" },
        { label: t("ticketCategories.title") },
      ]}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="container mx-auto p-4 sm:p-6 space-y-4"
      >
        <Card className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <CardHeader className="px-0 pt-0 space-y-4">
            <div>
              <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {t("ticketCategories.title")}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500 mt-1">
                {t("ticketCategories.description")}
              </CardDescription>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-between">
              <div className="w-full sm:max-w-md">
                <Search
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 px-4 rounded-xl border-emerald-600 dark:border-emerald-500/70 bg-white dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 hover:text-emerald-700 dark:hover:text-emerald-200 font-semibold text-xs cursor-pointer transition-colors"                  onClick={handleExportExcel}
                  disabled={filteredCategories.length === 0}
                >
                  <Download className="mr-2 w-4 h-4" />
                  {fb.excelExport}
                </Button>

                <Button
                  type="button"
                  style={{ color: "#ffffff" }}
                  className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-xs cursor-pointer"
                  onClick={() => navigate("/ticket-categories/create")}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  {t("ticketCategories.addCategory")}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-0 pb-0">
            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-600 hover:bg-blue-600">
                    <TableHead className="text-white font-semibold w-14">
                      {t("ticketCategories.columns.no")}
                    </TableHead>
                    <TableHead className="text-white font-semibold">
                      {t("ticketCategories.columns.name")}
                    </TableHead>
                    <TableHead className="text-white font-semibold">
                      {t("ticketCategories.columns.description")}
                    </TableHead>
                    <TableHead className="text-white font-semibold">
                      {t("ticketCategories.columns.subCategories")}
                    </TableHead>
                    <TableHead className="text-white font-semibold text-center w-28">
                      {t("ticketCategories.columns.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center h-28 text-sm text-slate-500"
                      >
                        {t("ticketCategories.loading")}
                      </TableCell>
                    </TableRow>
                  ) : filteredCategories.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center h-24 text-sm text-muted-foreground"
                      >
                        {t("ticketCategories.noCategories")}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCategories.map((cat, index) => (
                      <TableRow
                        key={cat.id}
                        className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                      >
                        <TableCell className="font-medium text-slate-600 dark:text-slate-300">
                          {index + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-800 dark:text-slate-100">
                          {cat.name}
                        </TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-300 max-w-[260px] truncate">
                          {cat.description || "-"}
                        </TableCell>
                        <TableCell>
                          {Array.isArray(cat.children) &&
                          cat.children.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {cat.children.map((child: any) => (
                                <span
                                  key={child.id}
                                  className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-full border border-blue-200/60 dark:border-blue-800"
                                >
                                  {child.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1.5 items-center justify-center">
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-blue-200/80 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white cursor-pointer transition-colors"                              onClick={() =>
                                navigate(`/ticket-categories/update/${cat.id}`)
                              }
                              title={t("common.edit")}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 rounded-lg border-red-200/80 dark:border-red-800/70 bg-red-50/60 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 dark:hover:text-white cursor-pointer transition-colors"                              onClick={() => {
                                setDeleteOpen(true);
                                setDeleteId(cat.id!);
                              }}
                              title={t("common.delete")}
                            >
                              <Trash className="w-3.5 h-3.5" />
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
      </motion.div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("ticketCategories.deleteConfirm.title")}
        description={t("ticketCategories.deleteConfirm.description")}
        yesText={t("ticketCategories.deleteConfirm.yes")}
        noText={t("ticketCategories.deleteConfirm.no")}
        onYes={handleDeleteCategory}
      />
    </Layout>
  );
}