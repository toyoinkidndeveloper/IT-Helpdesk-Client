import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Eye, RefreshCw, Trash2, Download } from "lucide-react";
import {
  getTickets,
  deleteTicket,
  type Ticket,
} from "@/services/api/tickets";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/context/LanguageContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";
import { exportToExcel, formatExportDateField } from "@/utils/exportToExcel";

const ticketsDict = {
  id: {
    pageTitle: "Manajemen Tiket",
    heading: "Dasbor Tiket",
    refresh: "Muat Ulang",
    exportExcel: "Ekspor Excel",
    allTicketsCount: "Semua Tiket Dukungan ({count})",
    searchPlaceholder: "Cari tiket...",
    filterByStatus: "Filter Status",
    allStatus: "Semua Status",
    open: "Terbuka (Open)",
    inProgress: "Sedang Diproses",
    waitingForUser: "Menunggu Pengguna",
    resolved: "Selesai (Resolved)",
    closed: "Ditutup (Closed)",
    cancelled: "Dibatalkan",
    critical: "Kritis",
    high: "Tinggi",
    medium: "Sedang",
    low: "Rendah",
    colTicketId: "ID Tiket",
    colSubject: "Subjek",
    colRequester: "Pemohon",
    colStatus: "Status",
    colPriority: "Prioritas",
    colCreated: "Dibuat",
    colAction: "Aksi",
    syncing: "Menyinkronkan data dengan server database...",
    noTickets: "Tidak ada tiket dukungan ditemukan.",
    reportTitle: "LAPORAN DATA TIKET DUKUNGAN IT HELPDESK",
    fileName: "Laporan_Tiket_Helpdesk",
    expNo: "No",
    expTicketNo: "Nomor Tiket",
    expSubject: "Subjek / Judul Tiket",
    expDescription: "Deskripsi Masalah",
    expCategory: "Kategori",
    expSubCategory: "Sub-Kategori",
    expDepartment: "Departemen",
    expRequester: "Nama Pemohon",
    expRequesterEmail: "Email Pemohon",
    expAssignee: "Ditangani Oleh (PIC)",
    expStatus: "Status Tiket",
    expPriority: "Prioritas",
    expCreatedAt: "Waktu Dibuat",
    expUpdatedAt: "Terakhir Diperbarui",
    expResolvedAt: "Waktu Selesai",
  },
  en: {
    pageTitle: "Tickets Management",
    heading: "Tickets Dashboard",
    refresh: "Refresh Data",
    exportExcel: "Export Excel",
    allTicketsCount: "All Support Tickets ({count})",
    searchPlaceholder: "Search tickets...",
    filterByStatus: "Filter by Status",
    allStatus: "All Status",
    open: "Open",
    inProgress: "In Progress",
    waitingForUser: "Waiting for User",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
    colTicketId: "Ticket ID",
    colSubject: "Subject",
    colRequester: "Requester",
    colStatus: "Status",
    colPriority: "Priority",
    colCreated: "Created",
    colAction: "Action",
    syncing: "Synchronizing data with database server...",
    noTickets: "No support tickets found in the database.",
    reportTitle: "IT HELPDESK SUPPORT TICKETS REPORT",
    fileName: "Support_Tickets_Report",
    expNo: "No",
    expTicketNo: "Ticket Number",
    expSubject: "Subject / Title",
    expDescription: "Issue Description",
    expCategory: "Category",
    expSubCategory: "Sub-Category",
    expDepartment: "Department",
    expRequester: "Requester Name",
    expRequesterEmail: "Requester Email",
    expAssignee: "Assigned To (PIC)",
    expStatus: "Status",
    expPriority: "Priority",
    expCreatedAt: "Created At",
    expUpdatedAt: "Updated At",
    expResolvedAt: "Resolved At",
  },
  ja: {
    pageTitle: "チケット管理",
    heading: "チケットダッシュボード",
    refresh: "データ更新",
    exportExcel: "Excel出力",
    allTicketsCount: "すべてのサポートチケット ({count})",
    searchPlaceholder: "チケットを検索...",
    filterByStatus: "ステータスで絞り込み",
    allStatus: "すべてのステータス",
    open: "新規受付 (Open)",
    inProgress: "対応中 (In Progress)",
    waitingForUser: "ユーザー確認待ち",
    resolved: "解決済み (Resolved)",
    closed: "完了 (Closed)",
    cancelled: "キャンセル",
    critical: "緊急 (Critical)",
    high: "高 (High)",
    medium: "中 (Medium)",
    low: "低 (Low)",
    colTicketId: "チケットID",
    colSubject: "件名",
    colRequester: "申請者",
    colStatus: "ステータス",
    colPriority: "優先度",
    colCreated: "作成日時",
    colAction: "アクション",
    syncing: "データベースサーバーと同期中...",
    noTickets: "サポートチケットが見つかりません。",
    reportTitle: "ITヘルプデスク サポートチケット一覧レポート",
    fileName: "サポートチケット一覧レポート",
    expNo: "番号",
    expTicketNo: "チケット番号",
    expSubject: "件名",
    expDescription: "問題の詳細",
    expCategory: "カテゴリー",
    expSubCategory: "サブカテゴリー",
    expDepartment: "部署",
    expRequester: "申請者名",
    expRequesterEmail: "申請者メール",
    expAssignee: "担当者 (PIC)",
    expStatus: "ステータス",
    expPriority: "優先度",
    expCreatedAt: "作成日時",
    expUpdatedAt: "更新日時",
    expResolvedAt: "解決日時",
  },
};

export default function Tickets() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const tx = ticketsDict[currentLang] || ticketsDict.en;
  const authUser = useAppSelector((state: RootState) => state.authUser?.user);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await getTickets();
      setTickets(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error(err);
      notify.error(
        err.message || "Failed to fetch tickets from database server"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    let result = [...tickets];
    if (statusFilter !== "ALL") {
      const targetStatus = statusFilter.toUpperCase().replace(/_/g, " ");
      result = result.filter(
        (t) =>
          String(t.status || "")
            .toUpperCase()
            .replace(/_/g, " ") === targetStatus
      );
    }
    if (search.trim()) {
      const lower = search.toLowerCase();
      result = result.filter(
        (t) =>
          (t.ticketNumber && t.ticketNumber.toLowerCase().includes(lower)) ||
          (t.title && t.title.toLowerCase().includes(lower)) ||
          (t.requester?.fullName &&
            t.requester.fullName.toLowerCase().includes(lower)) ||
          (t.requester?.username &&
            t.requester.username.toLowerCase().includes(lower))
      );
    }
    setFilteredTickets(result);
  }, [tickets, search, statusFilter]);

  const handleDeleteTicket = async (ticket: Ticket) => {
    const label = ticket.ticketNumber || `TKT-${ticket.id}`;
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus tiket ${label} secara permanen?`
      )
    ) {
      return;
    }

    setDeletingId(ticket.id);
    try {
      await deleteTicket(ticket.id);
      setTickets((prev) =>
        prev.filter((item) => String(item.id) !== String(ticket.id))
      );
      notify.success(`Tiket ${label} berhasil dihapus permanen`);
    } catch (err: any) {
      notify.error(err.message || "Gagal menghapus tiket");
    } finally {
      setDeletingId(null);
    }
  };

  const formatStatusText = (status: string) => {
    const clean = String(status || "")
      .toUpperCase()
      .replace(/_/g, " ");
    switch (clean) {
      case "OPEN":
        return tx.open;
      case "IN PROGRESS":
      case "PENDING":
        return tx.inProgress;
      case "WAITING FOR USER":
        return tx.waitingForUser;
      case "RESOLVED":
        return tx.resolved;
      case "CLOSED":
        return tx.closed;
      case "CANCELLED":
        return tx.cancelled;
      default:
        return status || "-";
    }
  };

  const formatPriorityText = (priority: string) => {
    const clean = String(priority || "").toUpperCase();
    if (clean === "CRITICAL") return tx.critical;
    if (clean === "HIGH") return tx.high;
    if (clean === "MEDIUM") return tx.medium;
    return tx.low;
  };

  const handleExportExcel = () => {
    const dataToExport = filteredTickets.map((t: any, index: number) => ({
      no: index + 1,
      ticketNumber: t.ticketNumber || `TKT-${t.id}`,
      title: t.title || "-",
      description: t.description || "-",
      category:
        typeof t.category === "object"
          ? t.category?.name || "-"
          : t.categoryName || "-",
      subCategory:
        typeof t.subCategory === "object"
          ? t.subCategory?.name || "-"
          : t.subCategoryName || "-",
      department:
        typeof t.department === "object"
          ? t.department?.name || "-"
          : t.requester?.department?.name || "-",
      requester: t.requester?.fullName || t.requester?.username || "-",
      requesterEmail: t.requester?.email || "-",
      assignee:
        t.assignee?.fullName ||
        t.assignee?.username ||
        t.assignedTo?.fullName ||
        "-",
      status: formatStatusText(t.status),
      priority: formatPriorityText(t.priority),
      createdAt: formatExportDateField(t.createdAt, currentLang),
      updatedAt: formatExportDateField(t.updatedAt, currentLang),
      resolvedAt: formatExportDateField(
        t.resolvedAt || t.closedAt,
        currentLang
      ),
    }));

    const columns = [
      { header: tx.expNo, key: "no", width: 8 },
      { header: tx.expTicketNo, key: "ticketNumber", width: 18 },
      { header: tx.expSubject, key: "title", width: 32 },
      { header: tx.expDescription, key: "description", width: 42 },
      { header: tx.expCategory, key: "category", width: 20 },
      { header: tx.expSubCategory, key: "subCategory", width: 20 },
      { header: tx.expDepartment, key: "department", width: 20 },
      { header: tx.expRequester, key: "requester", width: 24 },
      { header: tx.expRequesterEmail, key: "requesterEmail", width: 26 },
      { header: tx.expAssignee, key: "assignee", width: 22 },
      { header: tx.expStatus, key: "status", width: 18 },
      { header: tx.expPriority, key: "priority", width: 15 },
      { header: tx.expCreatedAt, key: "createdAt", width: 22 },
      { header: tx.expUpdatedAt, key: "updatedAt", width: 22 },
      { header: tx.expResolvedAt, key: "resolvedAt", width: 22 },
    ];

    const filterParts: string[] = [];
    if (statusFilter !== "ALL") {
      filterParts.push(`Status: ${formatStatusText(statusFilter)}`);
    }
    if (search.trim()) {
      filterParts.push(`Search: "${search.trim()}"`);
    }

    const exporterName =
      (authUser as any)?.fullName ||
      authUser?.username ||
      authUser?.email ||
      "System Admin";

    exportToExcel(dataToExport, columns, tx.fileName, {
      reportTitle: tx.reportTitle,
      language: currentLang,
      exportedBy: exporterName,
      filterInfo:
        filterParts.length > 0 ? filterParts.join(" | ") : undefined,
    });
  };

  const getStatusBadge = (status: string) => {
    const cleanStatus = String(status || "")
      .toUpperCase()
      .replace(/_/g, " ");
    switch (cleanStatus) {
      case "OPEN":
        return (
          <Badge className="bg-sky-500 hover:bg-sky-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.open}
          </Badge>
        );
      case "IN PROGRESS":
      case "PENDING":
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.inProgress}
          </Badge>
        );
      case "WAITING FOR USER":
        return (
          <Badge className="bg-purple-500 hover:bg-purple-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.waitingForUser}
          </Badge>
        );
      case "RESOLVED":
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.resolved}
          </Badge>
        );
      case "CLOSED":
        return (
          <Badge className="bg-slate-500 hover:bg-slate-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.closed}
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge className="bg-rose-500 hover:bg-rose-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
            {tx.cancelled}
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="text-[10px] font-bold rounded-lg px-2 py-0.5"
          >
            {status}
          </Badge>
        );
    }
  };

  const getPriorityBadge = (priority: string) => {
    const cleanPriority = String(priority || "").toUpperCase();
    if (cleanPriority === "CRITICAL") {
      return (
        <Badge className="bg-red-600 dark:bg-red-700 hover:bg-red-700 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
          {tx.critical}
        </Badge>
      );
    }
    if (cleanPriority === "HIGH") {
      return (
        <Badge className="bg-orange-500 hover:bg-orange-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
          {tx.high}
        </Badge>
      );
    }
    if (cleanPriority === "MEDIUM") {
      return (
        <Badge className="bg-yellow-500 hover:bg-yellow-600 text-slate-900 border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
          {tx.medium}
        </Badge>
      );
    }
    return (
      <Badge className="bg-green-500 hover:bg-green-600 text-white border-none rounded-lg text-[10px] font-bold px-2 py-0.5">
        {tx.low}
      </Badge>
    );
  };

  return (
    <Layout title={tx.pageTitle}>
      <div className="container mx-auto p-4 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center text-left">
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-modern">
            {tx.heading}
          </h1>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={filteredTickets.length === 0}
              className="rounded-xl gap-1.5 text-xs font-semibold border-emerald-600 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {tx.exportExcel}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTickets}
              disabled={loading}
              className="rounded-xl gap-2 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              {tx.refresh}
            </Button>
          </div>
        </div>

        <Card className="border-slate-200/60 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-md rounded-2xl overflow-hidden">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <CardTitle className="text-lg font-bold text-foreground">
                {tx.allTicketsCount.replace(
                  "{count}",
                  String(filteredTickets.length)
                )}
              </CardTitle>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder={tx.searchPlaceholder}
                    className="pl-9 h-10 rounded-xl border-slate-200 dark:border-slate-800 text-foreground"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[190px] h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-foreground">
                    <SelectValue placeholder={tx.filterByStatus} />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                    <SelectItem value="ALL">{tx.allStatus}</SelectItem>
                    <SelectItem value="OPEN">{tx.open}</SelectItem>
                    <SelectItem value="IN PROGRESS">{tx.inProgress}</SelectItem>
                    <SelectItem value="WAITING FOR USER">
                      {tx.waitingForUser}
                    </SelectItem>
                    <SelectItem value="RESOLVED">{tx.resolved}</SelectItem>
                    <SelectItem value="CLOSED">{tx.closed}</SelectItem>
                    <SelectItem value="CANCELLED">{tx.cancelled}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/50 dark:bg-slate-800/30">
                  <TableRow className="border-b border-slate-100 dark:border-slate-800">
                    <TableHead className="font-bold text-xs">
                      {tx.colTicketId}
                    </TableHead>
                    <TableHead className="font-bold text-xs">
                      {tx.colSubject}
                    </TableHead>
                    <TableHead className="font-bold text-xs">
                      {tx.colRequester}
                    </TableHead>
                    <TableHead className="font-bold text-xs">
                      {tx.colStatus}
                    </TableHead>
                    <TableHead className="font-bold text-xs">
                      {tx.colPriority}
                    </TableHead>
                    <TableHead className="font-bold text-xs">
                      {tx.colCreated}
                    </TableHead>
                    <TableHead className="font-bold text-xs text-right pr-6">
                      {tx.colAction}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody className="text-left">
                  {loading ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center h-32 text-sm text-muted-foreground font-semibold"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                          <span>{tx.syncing}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredTickets.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center h-24 text-sm text-muted-foreground font-medium"
                      >
                        {tx.noTickets}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTickets.map((ticket) => (
                      <TableRow
                        key={ticket.id}
                        className="border-b border-slate-100 dark:border-slate-800/60 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                      >
                        <TableCell className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          {ticket.ticketNumber || `TKT-${ticket.id}`}
                        </TableCell>
                        <TableCell className="font-semibold text-sm text-slate-800 dark:text-slate-200 max-w-[220px] truncate">
                          {ticket.title}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-slate-600 dark:text-slate-400">
                          {ticket.requester?.fullName ||
                            ticket.requester?.username ||
                            "-"}
                        </TableCell>
                        <TableCell>{getStatusBadge(ticket.status)}</TableCell>
                        <TableCell>
                          {getPriorityBadge(ticket.priority)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {ticket.createdAt
                            ? format(
                                new Date(ticket.createdAt),
                                "dd MMM yyyy HH:mm"
                              )
                            : "-"}
                        </TableCell>
                        <TableCell className="text-right pr-4">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="View Detail"
                              className="h-8 w-8 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                              onClick={() =>
                                navigate(`/tickets/detail/${ticket.id}`)
                              }
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete Ticket"
                              disabled={deletingId === ticket.id}
                              className="h-8 w-8 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                              onClick={() => handleDeleteTicket(ticket)}
                            >
                              <Trash2 className="h-4 w-4" />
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
      </div>
    </Layout>
  );
}