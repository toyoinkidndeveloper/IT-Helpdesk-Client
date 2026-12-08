import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getTicketByID, updateTicket, Ticket } from "@/services/api/tickets";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import { id as localeID, ja as localeJA, enUS as localeEN } from "date-fns/locale";
import { ArrowLeft, XCircle, ShieldCheck, UserCheck, Lock } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLanguage } from "@/context/LanguageContext";
import { ChatSection } from "./components/chat/ChatSection";

const portalDetailTranslations = {
  en: {
    lblCreated: "Created on",
    lblDescription: "Description",
    lblDetails: "Details",
    lblStatus: "STATUS",
    lblPriority: "PRIORITY",
    lblCategory: "CATEGORY",
    lblDepartment: "DEPARTMENT",
    lblAssignedTo: "ASSIGNED TO",
    unassigned: "Unassigned",
    you: "You",
    loading: "Loading ticket details...",
    notFound: "Ticket data not found",
    btnCancelTicket: "Cancel Ticket",
    cancelConfirm: "Are you sure you want to cancel this ticket request?",
    cancelSuccess: "Ticket request has been cancelled",
    cancelFailed: "Failed to cancel ticket",
    adminControls: "Admin / Superadmin Controls",
    adminDesc: "Take or update report status to sync user queue:",
    finalizedNotice:
      "This ticket is finalized (Completed / Closed). No further actions can be taken.",
    statusChangedSuccess: "Status successfully updated to",
    statusChangedFailed: "Failed to update status",
    takeFailed: "Failed to take ticket",
    btnTakeTicket: "Take Ticket",
    btnInProgress: "Set In Progress",
    btnClosed: "Set Closed",
    statusOpen: "OPEN",
    statusPending: "IN PROGRESS",
    statusClosed: "CLOSED",
    statusCancelled: "CANCELLED",
    prioCritical: "CRITICAL",
    prioHigh: "HIGH",
    prioMedium: "MEDIUM",
    prioLow: "LOW",
    deptGeneralAffairs: "General Affairs",
    catComputer: "Computer / Hardware",
  },
  id: {
    lblCreated: "Dibuat pada",
    lblDescription: "Deskripsi",
    lblDetails: "Detail Tiket",
    lblStatus: "STATUS",
    lblPriority: "PRIORITAS",
    lblCategory: "KATEGORI",
    lblDepartment: "DEPARTEMEN",
    lblAssignedTo: "DITUGASKAN KEPADA",
    unassigned: "Belum Ditugaskan",
    you: "Anda",
    loading: "Memuat detail tiket...",
    notFound: "Data tiket tidak ditemukan",
    btnCancelTicket: "Batalkan Tiket",
    cancelConfirm: "Apakah Anda yakin ingin membatalkan ajuan tiket ini?",
    cancelSuccess: "Ajuan tiket berhasil dibatalkan",
    cancelFailed: "Gagal membatalkan tiket",
    adminControls: "Kontrol Admin / Superadmin",
    adminDesc: "Ambil (Take) atau ubah status laporan untuk sinkronisasi antrian:",
    finalizedNotice:
      "Tiket ini sudah selesai / ditutup. Tidak ada pilihan keputusan lainnya.",
    statusChangedSuccess: "Status berhasil diubah ke",
    statusChangedFailed: "Gagal memperbarui status",
    takeFailed: "Gagal mengambil (Take) tiket",
    btnTakeTicket: "Take Tiket",
    btnInProgress: "Proses (In Progress)",
    btnClosed: "Selesai (Closed)",
    statusOpen: "BELUM DIPROSES",
    statusPending: "DALAM PROSES",
    statusClosed: "SELESAI",
    statusCancelled: "DIBATALKAN",
    prioCritical: "KRITIS",
    prioHigh: "TINGGI",
    prioMedium: "SEDANG",
    prioLow: "RENDAH",
    deptGeneralAffairs: "Urusan Umum / GA",
    catComputer: "Komputer / Perangkat",
  },
  ja: {
    lblCreated: "作成日時",
    lblDescription: "説明",
    lblDetails: "詳細",
    lblStatus: "ステータス",
    lblPriority: "優先度",
    lblCategory: "カテゴリ",
    lblDepartment: "部署",
    lblAssignedTo: "担当者",
    unassigned: "未割り当て",
    you: "あなた",
    loading: "チケットの詳細を読み込み中...",
    notFound: "チケットデータが見つかりません",
    btnCancelTicket: "チケットをキャンセル",
    cancelConfirm: "このチケット申請をキャンセルしてもよろしいですか？",
    cancelSuccess: "チケット申請がキャンセルされました",
    cancelFailed: "チケットのキャンセルに失敗しました",
    adminControls: "管理者コントロール",
    adminDesc: "チケットを担当 (Take) またはステータスを変更して同期:",
    finalizedNotice:
      "このチケットは完了またはクローズされたため、これ以上の操作はできません。",
    statusChangedSuccess: "ステータスが正常に変更されました:",
    statusChangedFailed: "ステータスの更新に失敗しました",
    takeFailed: "チケットの担当に失敗しました",
    btnTakeTicket: "チケットを担当 (Take)",
    btnInProgress: "進行中に設定",
    btnClosed: "完了に設定",
    statusOpen: "未対応",
    statusPending: "進行中",
    statusClosed: "完了",
    statusCancelled: "キャンセル済み",
    prioCritical: "緊急",
    prioHigh: "高",
    prioMedium: "中",
    prioLow: "低",
    deptGeneralAffairs: "総務部 (GA)",
    catComputer: "コンピュータ / ハードウェア",
  },
};

export default function PortalTicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

  const rawRole =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role;

  const normalizedRole = String(rawRole || "user")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const isAdminOrSuper = [
    "admin",
    "systemadmin",
    "administrator",
    "itadmin",
    "superadmin",
    "superadministrator",
  ].includes(normalizedRole);

  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const lang =
    portalDetailTranslations[activeLang] || portalDetailTranslations.en;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchTicket = async () => {
    setLoading(true);
    try {
      const apiData = await getTicketByID(id as string);
      if (apiData && (apiData.id || apiData.title)) {
        setTicket(apiData);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn("Gagal memuat detail tiket:", err);
    }
    notify.error(lang.notFound);
    navigate("/portal/tickets");
    setLoading(false);
  };

  useEffect(() => {
    if (id) fetchTicket();
  }, [id]);

  // Sinkronisasi otomatis saat tiket di-Take atau diperbarui dari sisi Admin/Superadmin
  useEffect(() => {
    if (!id) return;
    const syncTicket = async () => {
      try {
        const latest = await getTicketByID(id);
        if (latest) setTicket(latest);
      } catch {
        // Abaikan error polling latar belakang
      }
    };

    window.addEventListener("tickets-updated", syncTicket);
    window.addEventListener("storage", syncTicket);
    const interval = setInterval(syncTicket, 5000);

    return () => {
      window.removeEventListener("tickets-updated", syncTicket);
      window.removeEventListener("storage", syncTicket);
      clearInterval(interval);
    };
  }, [id]);

  const getStatusText = (status: string) => {
    const clean = String(status || "").toUpperCase();
    switch (clean) {
      case "CLOSED":
      case "RESOLVED":
        return lang.statusClosed;
      case "PENDING":
      case "IN PROGRESS":
        return lang.statusPending;
      case "CANCELLED":
        return lang.statusCancelled;
      case "OPEN":
      default:
        return lang.statusOpen;
    }
  };

  const getPriorityText = (priority: string) => {
    const clean = String(priority || "").toUpperCase();
    switch (clean) {
      case "CRITICAL":
        return lang.prioCritical;
      case "HIGH":
        return lang.prioHigh;
      case "MEDIUM":
        return lang.prioMedium;
      case "LOW":
      default:
        return lang.prioLow;
    }
  };

  const handleCancelTicket = async () => {
    if (!id || updating) return;
    if (!window.confirm(lang.cancelConfirm)) return;

    setUpdating(true);
    try {
      await updateTicket(id, { status: "CANCELLED" });
      setTicket((prev) => (prev ? { ...prev, status: "CANCELLED" } : prev));
      window.dispatchEvent(new Event("tickets-updated"));
      notify.success(lang.cancelSuccess);
    } catch (err: any) {
      notify.error(err?.message || lang.cancelFailed);
    } finally {
      setUpdating(false);
    }
  };

  const handleTakeTicket = async () => {
    if (!id || !authUser || updating) return;

    setUpdating(true);
    try {
      const assigneeObj = {
        id: authUser.id,
        fullName: authUser.fullName || authUser.username,
        username: authUser.username,
      };

      const currentStatus = String(ticket?.status || "OPEN").toUpperCase();
      const nextStatus =
        currentStatus === "OPEN" ? "IN PROGRESS" : ticket?.status || "IN PROGRESS";

      await updateTicket(id, {
        assigneeId: authUser.id,
        assignee: assigneeObj,
        status: nextStatus,
      });

      setTicket((prev) =>
        prev
          ? {
              ...prev,
              assigneeId: authUser.id,
              assignee: assigneeObj,
              status: nextStatus,
            }
          : prev
      );
      window.dispatchEvent(new Event("tickets-updated"));
      notify.success(
        `${lang.statusChangedSuccess} ${getStatusText(nextStatus)}`
      );
    } catch (err: any) {
      notify.error(err?.message || lang.takeFailed);
    } finally {
      setUpdating(false);
    }
  };

  const handleAdminStatusChange = async (newStatus: string) => {
    if (!id || updating) return;

    setUpdating(true);
    try {
      await updateTicket(id, { status: newStatus });
      setTicket((prev) => (prev ? { ...prev, status: newStatus } : prev));
      window.dispatchEvent(new Event("tickets-updated"));
      notify.success(
        `${lang.statusChangedSuccess} ${getStatusText(newStatus)}`
      );
    } catch (err: any) {
      notify.error(err?.message || lang.statusChangedFailed);
    } finally {
      setUpdating(false);
    }
  };

  const formatDateLocalized = (dateStr?: string) => {
    if (!dateStr) return "-";
    const dateObj = new Date(dateStr);
    if (activeLang === "ja") {
      return format(dateObj, "yyyy年MM月dd日 HH:mm", { locale: localeJA });
    }
    if (activeLang === "id") {
      return format(dateObj, "d MMM yyyy 'pukul' HH:mm", { locale: localeID });
    }
    return format(dateObj, "MMM d, yyyy 'at' HH:mm", { locale: localeEN });
  };

  const getStatusColor = (status: string) => {
    const clean = String(status || "").toUpperCase();
    switch (clean) {
      case "CLOSED":
      case "RESOLVED":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/40";
      case "PENDING":
      case "IN PROGRESS":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/40";
      case "CANCELLED":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/40";
      case "OPEN":
      default:
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/40";
    }
  };

  const getPriorityColor = (priority: string) => {
    const clean = String(priority || "").toUpperCase();
    switch (clean) {
      case "CRITICAL":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/40";
      case "HIGH":
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/40";
      case "MEDIUM":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/40";
      case "LOW":
      default:
        return "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/40";
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20 text-slate-500 font-semibold animate-pulse">
        {lang.loading}
      </div>
    );
  }

  if (!ticket) return null;

  const upperStatus = String(ticket.status || "").toUpperCase();
  const isTicketActive =
    upperStatus === "OPEN" ||
    upperStatus === "PENDING" ||
    upperStatus === "IN PROGRESS";

  const isTicketFinalized =
    upperStatus === "RESOLVED" ||
    upperStatus === "CLOSED" ||
    upperStatus === "CANCELLED";

  const isTicketTaken = Boolean(
    ticket.assigneeId ||
      (ticket.assignee &&
        (ticket.assignee.id ||
          (ticket.assignee.fullName &&
            ticket.assignee.fullName !== "Unassigned")))
  );

  // Jika superadmin masuk lewat User Portal untuk melihat tiket sendiri, ikuti aturan user kecuali dalam mode staff
  const isOwner =
    String(ticket.requesterId ?? ticket.requester?.id ?? "") ===
    String(authUser?.id ?? "");
  const effectiveStaffView = isAdminOrSuper && !isOwner;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 px-4 sm:px-6 py-6 text-left animate-pageEntrance">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            onClick={() => navigate("/portal/tickets")}
          >
            <ArrowLeft className="h-5 w-5 text-slate-700 dark:text-slate-300" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {ticket.title}
              </h2>
              <Badge
                variant="outline"
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wider border uppercase ${getStatusColor(
                  ticket.status
                )}`}
              >
                {getStatusText(ticket.status)}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm flex flex-wrap items-center gap-2 mt-1">
              <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                {ticket.ticketNumber || `TKT-${ticket.id}`}
              </span>
              <span>•</span>
              <span>
                {lang.lblCreated} {formatDateLocalized(ticket.createdAt)}
              </span>
            </p>
          </div>
        </div>

        {isTicketActive && (!isAdminOrSuper || isOwner) && (
          <Button
            variant="destructive"
            disabled={updating}
            onClick={handleCancelTicket}
            className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-2 cursor-pointer shadow-sm transition-all"
          >
            <XCircle className="h-4 w-4" />
            {lang.btnCancelTicket}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card className="rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {lang.lblDescription}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {ticket.description}
              </div>
            </CardContent>
          </Card>

          <div className="relative h-[560px] w-full flex flex-col overflow-hidden">
            <ChatSection
              ticketId={id as string}
              ticketStatus={ticket.status}
              currentUserId={authUser?.id}
              isTicketTaken={isTicketTaken}
              requesterId={ticket.requesterId ?? ticket.requester?.id}
              isStaffView={effectiveStaffView}
            />
          </div>
        </div>

        <div className="space-y-6">
          <Card className="rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {lang.lblDetails}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <div className="text-slate-400 mb-1 text-xs uppercase font-bold tracking-wider">
                  {lang.lblStatus}
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wider border uppercase ${getStatusColor(
                    ticket.status
                  )}`}
                >
                  {getStatusText(ticket.status)}
                </Badge>
              </div>

              <div>
                <div className="text-slate-400 mb-1 text-xs uppercase font-bold tracking-wider">
                  {lang.lblPriority}
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wider border uppercase ${getPriorityColor(
                    ticket.priority
                  )}`}
                >
                  {getPriorityText(ticket.priority)}
                </Badge>
              </div>

              <div>
                <div className="text-slate-400 mb-1 text-xs uppercase font-bold tracking-wider">
                  {lang.lblCategory}
                </div>
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  {ticket.category?.name || lang.catComputer}
                </div>
              </div>

              <div>
                <div className="text-slate-400 mb-1 text-xs uppercase font-bold tracking-wider">
                  {lang.lblDepartment}
                </div>
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  {ticket.department?.name === "General Affairs"
                    ? lang.deptGeneralAffairs
                    : ticket.department?.name || "-"}
                </div>
              </div>

              <div>
                <div className="text-slate-400 mb-1 text-xs uppercase font-bold tracking-wider">
                  {lang.lblAssignedTo}
                </div>
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  {ticket.assignee?.fullName &&
                  ticket.assignee?.fullName !== "Unassigned"
                    ? ticket.assignee.fullName
                    : ticket.assignee?.username || lang.unassigned}
                </div>
              </div>
            </CardContent>
          </Card>

          {isAdminOrSuper && (
            <Card className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                {lang.adminControls}
              </div>

              {isTicketFinalized ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/70 p-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                  <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{lang.finalizedNotice}</span>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-500">{lang.adminDesc}</p>

                  {!isTicketTaken && (
                    <Button
                      size="sm"
                      disabled={updating}
                      onClick={handleTakeTicket}
                      className="w-full text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                      {lang.btnTakeTicket}
                    </Button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updating}
                      className="text-xs font-bold rounded-lg border-blue-200 hover:bg-blue-600 hover:text-white cursor-pointer"
                      onClick={() => handleAdminStatusChange("IN PROGRESS")}
                    >
                      {lang.btnInProgress}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updating}
                      className="text-xs font-bold rounded-lg border-emerald-200 hover:bg-emerald-600 hover:text-white cursor-pointer"
                      onClick={() => handleAdminStatusChange("CLOSED")}
                    >
                      {lang.btnClosed}
                    </Button>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}