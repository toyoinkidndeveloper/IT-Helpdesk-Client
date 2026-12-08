import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getTicketByID,
  updateTicket,
  addTicketComment,
  Ticket,
} from "@/services/api/tickets";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import { id as localeID, ja as localeJA, enUS as localeEN } from "date-fns/locale";
import {
  ArrowLeft,
  Save,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLanguage } from "@/context/LanguageContext";
import { ChatSection } from "@/pages/Portal/components/chat/ChatSection";
import {
  formatActorRoleLabel,
  pushTicketActivityNotification,
} from "@/utils/ticketActivityNotifications";
import { TicketNotificationListener } from "@/components/TicketNotificationListener";

const adminDetailTranslations = {
  en: {
    pageTitle: "Ticket Detail",
    loading: "Loading ticket details...",
    failedLoad: "Failed to load ticket",
    failedUpdate: "Failed to update ticket",
    failedComplete: "Failed to complete ticket",
    failedClose: "Failed to close ticket",
    failedTake: "Failed to take ticket",
    requestedBy: "Requested by",
    on: "on",
    ticketInfo: "Ticket Information",
    manageTicket: "Manage Ticket",
    status: "Status",
    priority: "Priority",
    category: "Category",
    department: "Department",
    assignedTo: "Assigned To",
    unassigned: "Unassigned",
    saveChanges: "Save Changes",
    doneTicket: "Done Ticket",
    closeTicket: "Close Ticket",
    take: "Take",
    alreadyTaken: "has already been taken by",
    finalizedNotice:
      "This ticket is finalized (Completed / Closed). No further decisions or changes can be made.",
    closeModalTitle: "Close Ticket Confirmation",
    closeModalDesc:
      "Are you sure you want to close this ticket? Closed tickets cannot be modified by the user.",
    closeNoteLabel: "Closing Note (Optional)",
    closeNotePlaceholder: "Add a brief resolution or closing note...",
    btnCancel: "Cancel",
    btnConfirmClose: "Yes, Close Ticket",
    statusOpen: "Open",
    statusInProgress: "In Progress",
    statusWaiting: "Waiting for User",
    statusResolved: "Done (Resolved)",
    statusClosed: "Closed",
    statusCancelled: "Cancelled",
    prioLow: "Low",
    prioMedium: "Medium",
    prioHigh: "High",
    prioCritical: "Critical",
    confirmPrefix: "Confirmation",
    confirmBy: "by",
    confirmStatusUpdated: "Ticket status updated to",
    confirmPriorityLabel: "Priority",
    confirmDone: "Ticket confirmed as COMPLETED (Done / Resolved)",
    confirmClosed: "Ticket confirmed as CLOSED",
    confirmNotePrefix: "Note",
    confirmTaken: "Ticket taken and handling started",
  },
  id: {
    pageTitle: "Detail Tiket",
    loading: "Memuat detail tiket...",
    failedLoad: "Gagal memuat detail tiket",
    failedUpdate: "Gagal memperbarui tiket",
    failedComplete: "Gagal menyelesaikan tiket",
    failedClose: "Gagal menutup tiket",
    failedTake: "Gagal mengambil (Take) tiket",
    requestedBy: "Diajukan oleh",
    on: "pada",
    ticketInfo: "Informasi Tiket",
    manageTicket: "Kelola Tiket",
    status: "Status",
    priority: "Prioritas",
    category: "Kategori",
    department: "Departemen",
    assignedTo: "Ditugaskan Kepada",
    unassigned: "Belum Ditugaskan",
    saveChanges: "Simpan Perubahan",
    doneTicket: "Selesaikan Tiket (Done)",
    closeTicket: "Tutup Tiket (Close)",
    take: "Take",
    alreadyTaken: "sudah diambil oleh",
    finalizedNotice:
      "Tiket ini sudah selesai / ditutup. Tidak ada pilihan keputusan lainnya.",
    closeModalTitle: "Konfirmasi Tutup Tiket",
    closeModalDesc:
      "Apakah Anda yakin ingin menutup tiket ini? Tiket yang sudah ditutup tidak dapat diubah lagi oleh pengguna.",
    closeNoteLabel: "Catatan Penutupan (Opsional)",
    closeNotePlaceholder: "Tambahkan catatan penyelesaian singkat...",
    btnCancel: "Batal",
    btnConfirmClose: "Ya, Tutup Tiket",
    statusOpen: "Belum Diproses (Open)",
    statusInProgress: "Dalam Proses (In Progress)",
    statusWaiting: "Menunggu Pengguna",
    statusResolved: "Selesai (Resolved)",
    statusClosed: "Ditutup (Closed)",
    statusCancelled: "Dibatalkan (Cancelled)",
    prioLow: "Rendah",
    prioMedium: "Sedang",
    prioHigh: "Tinggi",
    prioCritical: "Kritis",
    confirmPrefix: "Konfirmasi",
    confirmBy: "oleh",
    confirmStatusUpdated: "Status tiket diperbarui menjadi",
    confirmPriorityLabel: "Prioritas",
    confirmDone: "Tiket dikonfirmasi SELESAI (Done / Resolved)",
    confirmClosed: "Tiket dikonfirmasi DITUTUP (Closed)",
    confirmNotePrefix: "Catatan",
    confirmTaken: "Tiket diambil (Take) dan mulai ditangani",
  },
  ja: {
    pageTitle: "チケット詳細",
    loading: "チケットの詳細を読み込み中...",
    failedLoad: "チケットの読み込みに失敗しました",
    failedUpdate: "チケットの更新に失敗しました",
    failedComplete: "チケットの完了に失敗しました",
    failedClose: "チケットのクローズに失敗しました",
    failedTake: "チケットの担当に失敗しました",
    requestedBy: "申請者:",
    on: "日時:",
    ticketInfo: "チケット情報",
    manageTicket: "チケット管理",
    status: "ステータス",
    priority: "優先度",
    category: "カテゴリ",
    department: "部署",
    assignedTo: "担当者",
    unassigned: "未割り当て",
    saveChanges: "変更を保存",
    doneTicket: "完了にする (Done)",
    closeTicket: "チケットを閉じる (Close)",
    take: "担当 (Take)",
    alreadyTaken: "はすでに担当されています:",
    finalizedNotice:
      "このチケットは完了またはクローズされたため、これ以上の操作や変更はできません。",
    closeModalTitle: "チケットクローズの確認",
    closeModalDesc:
      "このチケットを閉じてもよろしいですか？閉じたチケットはユーザーから変更できなくなります。",
    closeNoteLabel: "クローズメモ（任意）",
    closeNotePlaceholder: "解決内容やメモを入力...",
    btnCancel: "キャンセル",
    btnConfirmClose: "はい、チケットを閉じる",
    statusOpen: "未対応 (Open)",
    statusInProgress: "進行中 (In Progress)",
    statusWaiting: "ユーザー待ち",
    statusResolved: "解決済み (Resolved)",
    statusClosed: "完了 (Closed)",
    statusCancelled: "キャンセル済み",
    prioLow: "低",
    prioMedium: "中",
    prioHigh: "高",
    prioCritical: "緊急",
    confirmPrefix: "確認",
    confirmBy: "担当者:",
    confirmStatusUpdated: "チケットのステータスが更新されました:",
    confirmPriorityLabel: "優先度",
    confirmDone: "チケットが完了（解決済み）として確認されました",
    confirmClosed: "チケットがクローズ（完了）として確認されました",
    confirmNotePrefix: "メモ",
    confirmTaken: "チケットを担当し、対応を開始しました",
  },
};

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

  const { language } = useLanguage();
  const savedLang =
    typeof window !== "undefined"
      ? localStorage.getItem("dms-qa-language")
      : null;
  const activeLang = (language || savedLang || "en") as "en" | "id" | "ja";
  const t = adminDetailTranslations[activeLang] || adminDetailTranslations.en;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [updating, setUpdating] = useState(false);

  // State untuk CloseTicketModal
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [closeNote, setCloseNote] = useState("");

  const getStatusLabel = useCallback(
    (st: string) => {
      const clean = String(st || "").toUpperCase();
      switch (clean) {
        case "OPEN":
          return t.statusOpen;
        case "PENDING":
        case "IN PROGRESS":
          return t.statusInProgress;
        case "WAITING FOR USER":
          return t.statusWaiting;
        case "RESOLVED":
          return t.statusResolved;
        case "CLOSED":
          return t.statusClosed;
        case "CANCELLED":
          return t.statusCancelled;
        default:
          return st;
      }
    },
    [t]
  );

  const getPriorityLabel = useCallback(
    (prio: string) => {
      const clean = String(prio || "").toUpperCase();
      switch (clean) {
        case "LOW":
          return t.prioLow;
        case "MEDIUM":
          return t.prioMedium;
        case "HIGH":
          return t.prioHigh;
        case "CRITICAL":
          return t.prioCritical;
        default:
          return prio;
      }
    },
    [t]
  );

  const fetchTicket = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const data = await getTicketByID(id);
        setTicket(data);
        setStatus(String(data.status || "OPEN").toUpperCase());
        setPriority(String(data.priority || "MEDIUM").toUpperCase());
      } catch (err: any) {
        if (!silent) {
          notify.error(err?.message || t.failedLoad);
          navigate("/tickets");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, navigate, t.failedLoad]
  );

  useEffect(() => {
    if (!id) return;
    fetchTicket(false);

    const onSync = () => fetchTicket(true);
    const interval = setInterval(() => fetchTicket(true), 3000);

    window.addEventListener("tickets-updated", onSync);
    window.addEventListener("storage", onSync);

    return () => {
      window.removeEventListener("tickets-updated", onSync);
      window.removeEventListener("storage", onSync);
      clearInterval(interval);
    };
  }, [id, fetchTicket]);

  const actorName =
    authUser?.fullName || authUser?.username || "System Admin";
  const actorRole = formatActorRoleLabel(authUser);
  const ticketNumberLabel =
    ticket?.ticketNumber || (id ? `TKT-${id}` : "TICKET");

  const broadcastConfirmation = async (
    actionType: "TAKE" | "DONE" | "CLOSE" | "STATUS_UPDATE",
    detailText: string
  ) => {
    if (!id || !ticket) return;
    pushTicketActivityNotification({
      ticketId: id,
      ticketNumber: ticketNumberLabel,
      ticketTitle: ticket.title || "-",
      actionType,
      actorId: authUser?.id,
      actorName,
      actorRole,
      requesterId: ticket.requester?.id ?? ticket.requesterId,
      requesterUsername: ticket.requester?.username,
      detailText,
    });

    notify.success(
      `[${ticketNumberLabel}] ${detailText} (${actorName} - ${actorRole})`
    );

    const commentText =
      activeLang === "ja"
        ? `[${t.confirmPrefix}: ${actorRole}] ${detailText}（${t.confirmBy} ${actorName} / ${actorRole}）`
        : `[${t.confirmPrefix} ${actorRole}] ${detailText} ${t.confirmBy} ${actorName} (${actorRole})`;

    try {
      await addTicketComment(id, commentText, {
        id: authUser?.id,
        fullName: actorName,
        username: authUser?.username,
        role: authUser?.role,
      });
    } catch {
      // Abaikan jika gagal menulis log komentar agar aksi utama tetap dianggap sukses
    }
  };

  const upperTicketStatus = String(ticket?.status || "").toUpperCase();
  const isTicketFinalized =
    upperTicketStatus === "RESOLVED" ||
    upperTicketStatus === "CLOSED" ||
    upperTicketStatus === "CANCELLED";

  const handleUpdateStatus = async () => {
    if (!id || !ticket || updating || isTicketFinalized) return;
    setUpdating(true);
    try {
      const normalizedStatus = String(status).toUpperCase();
      const normalizedPriority = String(priority).toUpperCase();

      await updateTicket(id, {
        status: normalizedStatus,
        priority: normalizedPriority,
        ...(normalizedStatus === "RESOLVED"
          ? { resolvedAt: new Date().toISOString() }
          : {}),
        ...(normalizedStatus === "CLOSED"
          ? { closedAt: new Date().toISOString() }
          : {}),
      });

      await fetchTicket(true);
      window.dispatchEvent(new Event("tickets-updated"));

      const actionType =
        normalizedStatus === "RESOLVED"
          ? "DONE"
          : normalizedStatus === "CLOSED"
          ? "CLOSE"
          : "STATUS_UPDATE";

      await broadcastConfirmation(
        actionType,
        `${t.confirmStatusUpdated} ${getStatusLabel(
          normalizedStatus
        )} (${t.confirmPriorityLabel}: ${getPriorityLabel(normalizedPriority)})`
      );
    } catch (err: any) {
      notify.error(err?.message || t.failedUpdate);
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkDoneTicket = async () => {
    if (!id || !ticket || updating || isTicketFinalized) return;
    setUpdating(true);
    try {
      await updateTicket(id, {
        status: "RESOLVED",
        priority: String(priority || ticket.priority || "MEDIUM").toUpperCase(),
        assigneeId: ticket.assigneeId ?? authUser?.id,
        assignee: ticket.assignee || {
          id: authUser?.id,
          fullName: actorName,
          username: authUser?.username,
        },
        resolvedAt: new Date().toISOString(),
      });

      setStatus("RESOLVED");
      await fetchTicket(true);
      window.dispatchEvent(new Event("tickets-updated"));

      await broadcastConfirmation("DONE", t.confirmDone);
    } catch (err: any) {
      notify.error(err?.message || t.failedComplete);
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmCloseTicket = async () => {
    if (!id || !ticket || updating || isTicketFinalized) return;
    setUpdating(true);
    try {
      await updateTicket(id, {
        status: "CLOSED",
        priority: String(priority || ticket.priority || "MEDIUM").toUpperCase(),
        assigneeId: ticket.assigneeId ?? authUser?.id,
        assignee: ticket.assignee || {
          id: authUser?.id,
          fullName: actorName,
          username: authUser?.username,
        },
        closedAt: new Date().toISOString(),
      });

      setStatus("CLOSED");
      setIsCloseModalOpen(false);
      await fetchTicket(true);
      window.dispatchEvent(new Event("tickets-updated"));

      const noteSuffix = closeNote.trim()
        ? ` — ${t.confirmNotePrefix}: ${closeNote.trim()}`
        : "";
      await broadcastConfirmation("CLOSE", `${t.confirmClosed}${noteSuffix}`);
      setCloseNote("");
    } catch (err: any) {
      notify.error(err?.message || t.failedClose);
    } finally {
      setUpdating(false);
    }
  };

  const rawRole =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role;

  const normalizedRole = String(rawRole || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const isStaff = [
    "admin",
    "systemadmin",
    "administrator",
    "itadmin",
    "superadmin",
    "superadministrator",
  ].includes(normalizedRole);

  const isTicketTaken = Boolean(
    ticket?.assigneeId ||
      (ticket?.assignee &&
        (ticket.assignee.id ||
          (ticket.assignee.fullName &&
            ticket.assignee.fullName !== "Unassigned")))
  );

  const handleAssignToMe = async () => {
    if (!authUser || !id || !ticket || updating || isTicketFinalized) return;
    if (isTicketTaken) {
      notify.info(
        `${ticketNumberLabel} ${t.alreadyTaken} ${
          ticket.assignee?.fullName || ticket.assignee?.username
        }`
      );
      return;
    }

    setUpdating(true);
    try {
      const payload: any = {
        assigneeId: authUser.id,
        assignee: {
          id: authUser.id,
          fullName: actorName,
          username: authUser.username,
        },
      };

      if (String(ticket.status).toUpperCase() === "OPEN") {
        payload.status = "IN PROGRESS";
      }

      await updateTicket(id, payload);
      await fetchTicket(true);
      window.dispatchEvent(new Event("tickets-updated"));

      await broadcastConfirmation("TAKE", t.confirmTaken);
    } catch (err: any) {
      notify.error(err?.message || t.failedTake);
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
      return format(dateObj, "d MMM yyyy HH:mm", { locale: localeID });
    }
    return format(dateObj, "MMM d, yyyy HH:mm", { locale: localeEN });
  };

  const getStatusBadgeStyle = (st: string) => {
    const clean = String(st || "").toUpperCase();
    switch (clean) {
      case "CLOSED":
      case "RESOLVED":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/60";
      case "PENDING":
      case "IN PROGRESS":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/60";
      case "CANCELLED":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/60";
      default:
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/60";
    }
  };

  if (loading) {
    return (
      <Layout title={t.pageTitle}>
        <div className="text-center py-20 text-slate-500 font-semibold animate-pulse">
          {t.loading}
        </div>
      </Layout>
    );
  }

  if (!ticket) return null;

  return (
    <Layout title={t.pageTitle}>
      <div className="container mx-auto p-4 sm:p-6 space-y-6 max-w-6xl text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              onClick={() => navigate("/tickets")}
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
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md tracking-wider border uppercase ${getStatusBadgeStyle(
                    ticket.status
                  )}`}
                >
                  {getStatusLabel(ticket.status)}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm flex flex-wrap items-center gap-2 mt-1">
                <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                  {ticketNumberLabel}
                </span>
                <span>•</span>
                <span>
                  {t.requestedBy}{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {ticket.requester?.fullName ||
                      ticket.requester?.username ||
                      "User"}
                  </strong>{" "}
                  {t.on} {formatDateLocalized(ticket.createdAt)}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  {t.ticketInfo}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ticket.description}
                </div>
              </CardContent>
            </Card>

            <div className="relative h-[560px] w-full flex flex-col overflow-hidden rounded-2xl">
              <ChatSection
                ticketId={id as string}
                ticketStatus={ticket.status}
                currentUserId={authUser?.id}
                isTicketTaken={isTicketTaken}
                requesterId={ticket.requesterId ?? ticket.requester?.id}
                isStaffView={isStaff}
              />
            </div>
          </div>

          <div className="space-y-6">
            <Card className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  {t.manageTicket}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isTicketFinalized ? (
                  <>
                    <div className="space-y-1.5">
                      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                        {t.status}
                      </div>
                      <div>
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-extrabold px-2.5 py-1 rounded-md tracking-wider border uppercase ${getStatusBadgeStyle(
                            ticket.status
                          )}`}
                        >
                          {getStatusLabel(ticket.status)}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                        {t.priority}
                      </div>
                      <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {getPriorityLabel(ticket.priority)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                      <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{t.finalizedNotice}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                        {t.status}
                      </div>
                      <Select value={status} onValueChange={setStatus}>
                        <SelectTrigger className="rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                          <SelectValue placeholder={t.status} />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="OPEN">{t.statusOpen}</SelectItem>
                          <SelectItem value="IN PROGRESS">
                            {t.statusInProgress}
                          </SelectItem>
                          <SelectItem value="WAITING FOR USER">
                            {t.statusWaiting}
                          </SelectItem>
                          <SelectItem value="RESOLVED">
                            {t.statusResolved}
                          </SelectItem>
                          <SelectItem value="CLOSED">
                            {t.statusClosed}
                          </SelectItem>
                          <SelectItem value="CANCELLED">
                            {t.statusCancelled}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                        {t.priority}
                      </div>
                      <Select value={priority} onValueChange={setPriority}>
                        <SelectTrigger className="rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                          <SelectValue placeholder={t.priority} />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="LOW">{t.prioLow}</SelectItem>
                          <SelectItem value="MEDIUM">{t.prioMedium}</SelectItem>
                          <SelectItem value="HIGH">{t.prioHigh}</SelectItem>
                          <SelectItem value="CRITICAL">
                            {t.prioCritical}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      className="w-full mt-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
                      onClick={handleUpdateStatus}
                      disabled={
                        updating ||
                        (status === upperTicketStatus &&
                          priority ===
                            String(ticket.priority).toUpperCase())
                      }
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {t.saveChanges}
                    </Button>

                    <Button
                      className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
                      disabled={updating}
                      onClick={handleMarkDoneTicket}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      {t.doneTicket}
                    </Button>

                    <Button
                      variant="destructive"
                      className="w-full rounded-xl font-bold shadow-xs cursor-pointer"
                      disabled={updating}
                      onClick={() => setIsCloseModalOpen(true)}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      {t.closeTicket}
                    </Button>
                  </>
                )}

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5 mt-4">
                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      {t.category}
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.category?.name || "-"}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      {t.department}
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.department?.name || "-"}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      {t.assignedTo}
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span>
                        {ticket.assignee?.fullName ||
                          ticket.assignee?.username ||
                          t.unassigned}
                      </span>
                      {!isTicketTaken &&
                        isStaff &&
                        !isTicketFinalized && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleAssignToMe}
                            disabled={updating}
                            className="h-7 px-2.5 text-xs font-bold rounded-lg border-blue-200 text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer"
                          >
                            {t.take}
                          </Button>
                        )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Close Ticket Confirmation Modal */}
      {isCloseModalOpen && !isTicketFinalized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.closeModalTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t.closeModalDesc}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.closeNoteLabel}
              </label>
              <textarea
                rows={3}
                value={closeNote}
                onChange={(e) => setCloseNote(e.target.value)}
                placeholder={t.closeNotePlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                disabled={updating}
                onClick={() => {
                  setIsCloseModalOpen(false);
                  setCloseNote("");
                }}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                {t.btnCancel}
              </Button>
              <Button
                variant="destructive"
                disabled={updating}
                onClick={handleConfirmCloseTicket}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                {t.btnConfirmClose}
              </Button>
            </div>
          </div>
        </div>
      )}

      <TicketNotificationListener />
    </Layout>
  );
}