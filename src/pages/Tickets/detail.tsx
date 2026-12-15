import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getTicketByID,
  updateTicket,
  takeTicket,
  addTicketComment,
  Ticket,
} from "@/services/api/tickets";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import {
  id as localeID,
  ja as localeJA,
  enUS as localeEN,
} from "date-fns/locale";
import {
  ArrowLeft,
  ShieldCheck,
  UserCheck,
  Lock,
  CheckCircle2,
  Clock,
  RotateCcw,
} from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLanguage } from "@/context/LanguageContext";
import { getAccountAvatarKey } from "@/components/layout/profile";
import { ChatSection } from "@/pages/Portal/components/chat/ChatSection";
import {
  pushTicketActivityNotification,
  formatActorRoleLabel,
} from "@/utils/ticketActivityNotifications";

const adminDetailTranslations = {
  en: {
    pageTitle: "Ticket Detail",
    lblCreated: "Created on",
    lblRequester: "REQUESTER",
    lblDescription: "Ticket Information",
    lblDetails: "Manage Ticket",
    lblStatus: "STATUS",
    lblPriority: "PRIORITY",
    lblCategory: "CATEGORY",
    lblDepartment: "DEPARTMENT",
    lblAssignedTo: "ASSIGNED TO",
    unassigned: "Unassigned",
    loading: "Loading ticket details...",
    notFound: "Ticket data not found",
    adminControls: "Admin / Superadmin Controls",
    adminDesc: "Take ticket or update status to sync with user:",
    mustTakeFirst:
      "Click 'Take Ticket' first to lock ownership and unlock the discussion.",
    finalizedNotice:
      "This ticket is finalized / closed. No further actions can be taken.",
    cancelledNotice:
      "This ticket was cancelled by the user and is permanently closed.",
    btnTakeTicket: "Take Ticket",
    btnInProgress: "In Progress",
    btnResolved: "Done / Resolved",
    btnClosed: "Close Ticket",
    btnReopen: "Reopen Ticket",
    alreadyTaken: "is already taken by",
    confirmTaken: "Ticket successfully taken by",
    failedTake: "Failed to take ticket",
    statusUpdated: "Ticket status updated to",
    statusFailed: "Failed to update ticket status",
    priorityUpdated: "Priority updated to",
    priorityFailed: "Failed to update priority",
    statusOpen: "OPEN",
    statusPending: "IN PROGRESS",
    statusResolved: "RESOLVED",
    statusClosed: "CLOSED",
    statusCancelled: "CANCELLED",
    prioCritical: "Critical",
    prioHigh: "High",
    prioMedium: "Medium",
    prioLow: "Low",
  },
  id: {
    pageTitle: "Detail Tiket",
    lblCreated: "Diajukan pada",
    lblRequester: "PEMOHON (USER)",
    lblDescription: "Informasi Tiket",
    lblDetails: "Kelola Tiket",
    lblStatus: "STATUS",
    lblPriority: "PRIORITAS",
    lblCategory: "KATEGORI",
    lblDepartment: "DEPARTEMEN",
    lblAssignedTo: "DITUGASKAN KEPADA",
    unassigned: "Belum Diambil (Unassigned)",
    loading: "Memuat detail tiket...",
    notFound: "Data tiket tidak ditemukan",
    adminControls: "Kontrol Admin / Superadmin",
    adminDesc: "Ambil (Take) tiket atau perbarui status penanganan:",
    mustTakeFirst:
      "Tekan tombol 'Take Tiket' terlebih dahulu untuk mengunci PIC dan membuka kolom chat.",
    finalizedNotice:
      "Tiket ini sudah selesai / ditutup. Tidak ada pilihan keputusan lainnya.",
    cancelledNotice:
      "Tiket ini telah dibatalkan oleh pengguna dan ditutup permanen.",
    btnTakeTicket: "Take Tiket",
    btnInProgress: "Proses (In Progress)",
    btnResolved: "Selesai (Resolved)",
    btnClosed: "Tutup (Closed)",
    btnReopen: "Buka Kembali (Reopen)",
    alreadyTaken: "sudah diambil oleh",
    confirmTaken: "Tiket berhasil diambil oleh",
    failedTake: "Gagal mengambil (Take) tiket",
    statusUpdated: "Status tiket diperbarui menjadi",
    statusFailed: "Gagal memperbarui status tiket",
    priorityUpdated: "Prioritas diperbarui menjadi",
    priorityFailed: "Gagal memperbarui prioritas",
    statusOpen: "BELUM DIPROSES",
    statusPending: "DALAM PROSES",
    statusResolved: "SELESAI (RESOLVED)",
    statusClosed: "DITUTUP (CLOSED)",
    statusCancelled: "DIBATALKAN",
    prioCritical: "Kritis",
    prioHigh: "Tinggi",
    prioMedium: "Sedang",
    prioLow: "Rendah",
  },
  ja: {
    pageTitle: "チケット詳細",
    lblCreated: "作成日時",
    lblRequester: "申請者",
    lblDescription: "説明",
    lblDetails: "チケット詳細",
    lblStatus: "ステータス",
    lblPriority: "優先度",
    lblCategory: "カテゴリ",
    lblDepartment: "部署",
    lblAssignedTo: "担当者",
    unassigned: "未割り当て",
    loading: "チケット詳細を読み込み中...",
    notFound: "チケットデータが見つかりません",
    adminControls: "管理者コントロール",
    adminDesc: "チケットを担当 (Take) またはステータスを更新:",
    mustTakeFirst:
      "先に「チケットを担当 (Take)」をクリックして担当者を確定し、チャットを有効化してください。",
    finalizedNotice: "このチケットは完了またはクローズされています。",
    cancelledNotice: "このチケットはユーザーによりキャンセルされました。",
    btnTakeTicket: "チケットを担当 (Take)",
    btnInProgress: "進行中",
    btnResolved: "完了 (Resolved)",
    btnClosed: "クローズ (Closed)",
    btnReopen: "再開 (Reopen)",
    alreadyTaken: "は既に次の担当者が対応中です:",
    confirmTaken: "チケットを担当しました:",
    failedTake: "チケットの担当に失敗しました",
    statusUpdated: "ステータスが更新されました:",
    statusFailed: "ステータスの更新に失敗しました",
    priorityUpdated: "優先度が更新されました:",
    priorityFailed: "優先度の更新に失敗しました",
    statusOpen: "未対応",
    statusPending: "進行中",
    statusResolved: "解決済み",
    statusClosed: "完了",
    statusCancelled: "キャンセル済み",
    prioCritical: "緊急",
    prioHigh: "高",
    prioMedium: "中",
    prioLow: "低",
  },
};

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );
  const { language } = useLanguage();
  const activeLang = (language || "id") as "en" | "id" | "ja";
  const t = adminDetailTranslations[activeLang] || adminDetailTranslations.en;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [, setProfileTick] = useState(0);

  const fetchTicket = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const apiData = await getTicketByID(id);
        if (apiData && (apiData.id || apiData.title)) {
          setTicket(apiData);
          if (!silent) setLoading(false);
          return;
        }
      } catch (err) {
        console.warn("Gagal memuat detail tiket:", err);
      }

      if (!silent) {
        notify.error(t.notFound);
        navigate("/tickets");
        setLoading(false);
      }
    },
    [id, navigate, t.notFound]
  );

  useEffect(() => {
    fetchTicket(false);
  }, [fetchTicket]);

  // Sinkronisasi otomatis lintas akun & perangkat setiap 3.5 detik + event profil
  useEffect(() => {
    if (!id) return;
    const handleSync = () => fetchTicket(true);
    const handleProfileRefresh = () => {
      setProfileTick((n) => n + 1);
      fetchTicket(true);
    };

    window.addEventListener("tickets-updated", handleSync);
    window.addEventListener("profile-data-updated", handleProfileRefresh);
    window.addEventListener("profile-avatar-updated", handleProfileRefresh);
    const interval = setInterval(handleSync, 3500);

    return () => {
      window.removeEventListener("tickets-updated", handleSync);
      window.removeEventListener("profile-data-updated", handleProfileRefresh);
      window.removeEventListener(
        "profile-avatar-updated",
        handleProfileRefresh
      );
      clearInterval(interval);
    };
  }, [id, fetchTicket]);

  const getStatusText = (status: string) => {
    const clean = String(status || "").toUpperCase();
    switch (clean) {
      case "RESOLVED":
        return t.statusResolved;
      case "CLOSED":
        return t.statusClosed;
      case "PENDING":
      case "IN PROGRESS":
        return t.statusPending;
      case "CANCELLED":
      case "CANCELED":
        return t.statusCancelled;
      case "OPEN":
      default:
        return t.statusOpen;
    }
  };

  const getStatusColor = (status: string) => {
    const clean = String(status || "").toUpperCase();
    switch (clean) {
      case "CLOSED":
      case "RESOLVED":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/60";
      case "PENDING":
      case "IN PROGRESS":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/60";
      case "CANCELLED":
      case "CANCELED":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/60";
      case "OPEN":
      default:
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/60";
    }
  };

  const getPriorityColor = (priority: string) => {
    const clean = String(priority || "").toUpperCase();
    switch (clean) {
      case "CRITICAL":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/60";
      case "HIGH":
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/60";
      case "MEDIUM":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/60";
      case "LOW":
      default:
        return "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/60";
    }
  };

  const formatDateLocalized = (dateStr?: string) => {
    if (!dateStr) return "-";
    const dateObj = new Date(dateStr);
    if (Number.isNaN(dateObj.getTime())) return "-";

    if (activeLang === "ja") {
      return format(dateObj, "yyyy年MM月dd日 HH:mm", { locale: localeJA });
    }
    if (activeLang === "id") {
      return format(dateObj, "d MMM yyyy HH:mm", { locale: localeID });
    }
    return format(dateObj, "MMM d, yyyy HH:mm", { locale: localeEN });
  };

  if (loading) {
    return (
      <Layout title={t.pageTitle}>
        <div className="container mx-auto p-4">
          <div className="text-center py-20 text-slate-500 font-semibold animate-pulse">
            {t.loading}
          </div>
        </div>
      </Layout>
    );
  }

  if (!ticket) return null;

  const upperStatus = String(ticket.status || "").toUpperCase();
  const isTicketCancelled =
    upperStatus === "CANCELLED" || upperStatus === "CANCELED";
  const isTicketFinalized =
    upperStatus === "RESOLVED" ||
    upperStatus === "CLOSED" ||
    isTicketCancelled;

  // Cek apakah di riwayat chat sudah pernah ada log konfirmasi Take Ticket
  const takeComment = Array.isArray((ticket as any).comments)
    ? (ticket as any).comments.find((c: any) =>
        /\[(?:Konfirmasi|Confirmation|確認)[^\]]*\]\s*(?:Tiket diambil|Ticket taken|チケットを担当)/i.test(
          String(c?.content || "")
        )
      )
    : null;

  const isTicketTaken = Boolean(
    ticket.assigneeId ||
      ticket.takenAt ||
      (ticket.assignee &&
        (ticket.assignee.id ||
          (ticket.assignee.fullName &&
            ticket.assignee.fullName !== "Unassigned"))) ||
      takeComment
  );

  // Sinkronisasi data Pemohon (User) dari API + profil akun aktif jika cocok
  const rawRequester: any = ticket.requester || {};
  const isSameAsAuthUser =
    authUser &&
    String(authUser.id) ===
      String(ticket.requesterId ?? rawRequester.id ?? "");

  const requesterAvatarKey = getAccountAvatarKey(
    isSameAsAuthUser ? authUser : rawRequester
  );
  const localRequesterAvatar = requesterAvatarKey
    ? localStorage.getItem(requesterAvatarKey)
    : null;

  const requesterDisplayName =
    (isSameAsAuthUser && (authUser.fullName || authUser.name)) ||
    rawRequester.fullName ||
    rawRequester.name ||
    rawRequester.username ||
    "-";

  const requesterUsername =
    (isSameAsAuthUser && authUser.username) || rawRequester.username || "";

  const requesterAvatarUrl =
    (isSameAsAuthUser && (authUser.avatar || authUser.photoUrl)) ||
    rawRequester.avatar ||
    rawRequester.photoUrl ||
    rawRequester.profilePhoto ||
    localRequesterAvatar ||
    "";

  const requesterInitial = String(requesterDisplayName)
    .trim()
    .charAt(0)
    .toUpperCase();

  // Sinkronisasi data PIC (Assigned To)
  const rawAssignee: any =
    (ticket.assignee &&
    (ticket.assignee.id ||
      (ticket.assignee.fullName && ticket.assignee.fullName !== "Unassigned"))
      ? ticket.assignee
      : takeComment?.user) || null;

  const isAssigneeAuthUser =
    authUser &&
    rawAssignee &&
    String(authUser.id) === String(rawAssignee.id ?? "");

  const assigneeAvatarKey = rawAssignee
    ? getAccountAvatarKey(isAssigneeAuthUser ? authUser : rawAssignee)
    : null;
  const localAssigneeAvatar = assigneeAvatarKey
    ? localStorage.getItem(assigneeAvatarKey)
    : null;

  const assignedStaffName =
    (isAssigneeAuthUser && (authUser.fullName || authUser.name)) ||
    (rawAssignee?.fullName && rawAssignee.fullName !== "Unassigned"
      ? rawAssignee.fullName
      : rawAssignee?.username) ||
    t.unassigned;

  const assignedStaffAvatar =
    (isAssigneeAuthUser && (authUser.avatar || authUser.photoUrl)) ||
    rawAssignee?.avatar ||
    rawAssignee?.photoUrl ||
    localAssigneeAvatar ||
    "";

  const ticketNumberLabel = ticket.ticketNumber || `TKT-${ticket.id}`;
  const actorName = authUser?.fullName || authUser?.username || "Admin";
  const actorRole = formatActorRoleLabel(authUser);

  const handleAssignToMe = async () => {
    if (!authUser || !id || updating || isTicketFinalized) return;

    if (isTicketTaken) {
      notify.info(
        `${ticketNumberLabel} ${t.alreadyTaken} ${assignedStaffName}`
      );
      return;
    }

    setUpdating(true);
    try {
      await takeTicket(ticket.id ?? id);
      await fetchTicket(true);

      pushTicketActivityNotification({
        ticketId: ticket.id ?? id,
        ticketNumber: ticketNumberLabel,
        ticketTitle: ticket.title,
        actionType: "TAKE",
        actorId: authUser.id,
        actorName,
        actorRole,
        requesterId: ticket.requesterId ?? ticket.requester?.id,
        requesterUsername: ticket.requester?.username,
        detailText: `Tiket diambil (Take) oleh ${actorName}`,
      });

      window.dispatchEvent(new Event("tickets-updated"));
      notify.success(
        `[${ticketNumberLabel}] ${t.confirmTaken} ${actorName} (${actorRole})`
      );
    } catch (err: any) {
      notify.error(err?.message || t.failedTake);
      await fetchTicket(true);
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!id || updating) return;
    setUpdating(true);
    try {
      await updateTicket(ticket.id ?? id, { status: newStatus });
      const cleanNew = newStatus.toUpperCase();

      let confirmMsg = `[Confirmation ${actorRole}] Ticket status updated to ${cleanNew} by ${actorName}`;
      let actionType: "DONE" | "CLOSE" | "REOPEN" | "STATUS_UPDATE" =
        "STATUS_UPDATE";

      if (cleanNew === "RESOLVED") {
        confirmMsg = `[Confirmation ${actorRole}] Ticket confirmed as COMPLETED by ${actorName}`;
        actionType = "DONE";
      } else if (cleanNew === "CLOSED") {
        confirmMsg = `[Confirmation ${actorRole}] Ticket confirmed as CLOSED by ${actorName}`;
        actionType = "CLOSE";
      } else if (cleanNew === "IN PROGRESS" && isTicketFinalized) {
        confirmMsg = `[Confirmation ${actorRole}] Ticket reopened by ${actorName}`;
        actionType = "REOPEN";
      }

      try {
        await addTicketComment(ticket.id ?? id, confirmMsg);
      } catch {
        // Abaikan jika log komentar opsional gagal tertulis
      }

      await fetchTicket(true);

      pushTicketActivityNotification({
        ticketId: ticket.id ?? id,
        ticketNumber: ticketNumberLabel,
        ticketTitle: ticket.title,
        actionType,
        actorId: authUser?.id,
        actorName,
        actorRole,
        requesterId: ticket.requesterId ?? ticket.requester?.id,
        requesterUsername: ticket.requester?.username,
        detailText: confirmMsg,
      });

      window.dispatchEvent(new Event("tickets-updated"));
      notify.success(`${t.statusUpdated} ${getStatusText(newStatus)}`);
    } catch (err: any) {
      notify.error(err?.message || t.statusFailed);
    } finally {
      setUpdating(false);
    }
  };

  const handlePriorityChange = async (newPriority: string) => {
    if (!id || updating || isTicketFinalized) return;
    setUpdating(true);
    try {
      await updateTicket(ticket.id ?? id, { priority: newPriority });
      await fetchTicket(true);
      notify.success(`${t.priorityUpdated} ${newPriority}`);
    } catch (err: any) {
      notify.error(err?.message || t.priorityFailed);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Layout title={t.pageTitle}>
      <div className="container mx-auto p-4 space-y-6 text-left animate-pageEntrance">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              onClick={() => navigate("/tickets")}
            >
              <ArrowLeft className="h-5 w-5 text-slate-700 dark:text-slate-300" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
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
              <p className="text-muted-foreground text-xs sm:text-sm flex flex-wrap items-center gap-2 mt-1">
                <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                  {ticketNumberLabel}
                </span>
                <span>•</span>
                <span>
                  {t.lblCreated} {formatDateLocalized(ticket.createdAt)}
                </span>
              </p>
            </div>
          </div>

          {!isTicketTaken && !isTicketFinalized && (
            <Button
              disabled={updating}
              onClick={handleAssignToMe}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-2 cursor-pointer shadow-sm"
            >
              <UserCheck className="h-4 w-4" />
              {t.btnTakeTicket}
            </Button>
          )}
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* KOLOM KIRI: INFORMASI TIKET & DISKUSI */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-200">
                  {t.lblDescription}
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
                ticketId={String(ticket.id ?? id)}
                ticketStatus={ticket.status}
                currentUserId={authUser?.id}
                isTicketTaken={isTicketTaken}
                requesterId={ticket.requesterId ?? ticket.requester?.id}
                isStaffView={true}
              />
            </div>
          </div>

          {/* KOLOM KANAN: KELOLA TIKET & KONTROL ADMIN */}
          <div className="space-y-6">
            <Card className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  {t.lblDetails}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <div className="text-slate-400 mb-1 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblStatus}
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
                  <div className="text-slate-400 mb-1 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblPriority}
                  </div>
                  {!isTicketFinalized ? (
                    <select
                      disabled={updating}
                      value={String(ticket.priority || "LOW").toUpperCase()}
                      onChange={(e) => handlePriorityChange(e.target.value)}
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer ${getPriorityColor(
                        ticket.priority
                      )}`}
                    >
                      <option value="LOW">{t.prioLow}</option>
                      <option value="MEDIUM">{t.prioMedium}</option>
                      <option value="HIGH">{t.prioHigh}</option>
                      <option value="CRITICAL">{t.prioCritical}</option>
                    </select>
                  ) : (
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      {String(ticket.priority || "").toUpperCase() ===
                      "CRITICAL"
                        ? t.prioCritical
                        : String(ticket.priority || "").toUpperCase() === "HIGH"
                        ? t.prioHigh
                        : String(ticket.priority || "").toUpperCase() ===
                          "MEDIUM"
                        ? t.prioMedium
                        : t.prioLow}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-slate-400 mb-1.5 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblRequester}
                  </div>
                  <div className="flex items-center gap-2.5">
                    {requesterAvatarUrl ? (
                      <img
                        src={requesterAvatarUrl}
                        alt={requesterDisplayName}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
                        {requesterInitial || "U"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {requesterDisplayName}
                      </div>
                      {requesterUsername &&
                        requesterUsername !== requesterDisplayName && (
                          <div className="text-[11px] text-slate-400 truncate">
                            @{requesterUsername}
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 mb-1 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblCategory}
                  </div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    {ticket.category?.name || "-"}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 mb-1 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblDepartment}
                  </div>
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    {ticket.department?.name || "-"}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 mb-1.5 text-[11px] uppercase font-bold tracking-wider">
                    {t.lblAssignedTo}
                  </div>
                  {isTicketTaken ? (
                    <div className="flex items-center gap-2.5">
                      {assignedStaffAvatar ? (
                        <img
                          src={assignedStaffAvatar}
                          alt={assignedStaffName}
                          className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                          {String(assignedStaffName)
                            .trim()
                            .charAt(0)
                            .toUpperCase() || "A"}
                        </div>
                      )}
                      <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                        {assignedStaffName}
                      </span>
                    </div>
                  ) : (
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      {t.unassigned}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* PANEL KONTROL ADMIN / SUPERADMIN */}
            <Card className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                {t.adminControls}
              </div>

              {isTicketCancelled ? (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white/80 dark:bg-slate-950/70 p-3 flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-400">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{t.cancelledNotice}</span>
                </div>
              ) : isTicketFinalized ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/70 p-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                    <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t.finalizedNotice}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => handleStatusChange("IN PROGRESS")}
                    className="w-full text-xs font-bold rounded-xl border-blue-200 text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    {t.btnReopen}
                  </Button>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {!isTicketTaken ? t.mustTakeFirst : t.adminDesc}
                  </p>

                  {!isTicketTaken && (
                    <Button
                      size="sm"
                      disabled={updating}
                      onClick={handleAssignToMe}
                      className="w-full text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                      {t.btnTakeTicket}
                    </Button>
                  )}

                  {isTicketTaken && (
                    <div className="flex flex-col gap-2">
                      {upperStatus !== "IN PROGRESS" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updating}
                          onClick={() => handleStatusChange("IN PROGRESS")}
                          className="w-full text-xs font-bold rounded-xl border-blue-200 hover:bg-blue-600 hover:text-white cursor-pointer"
                        >
                          <Clock className="h-3.5 w-3.5 mr-1.5" />
                          {t.btnInProgress}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        disabled={updating}
                        onClick={() => handleStatusChange("RESOLVED")}
                        className="w-full text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                        {t.btnResolved}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updating}
                        onClick={() => handleStatusChange("CLOSED")}
                        className="w-full text-xs font-bold rounded-xl border-slate-300 dark:border-slate-700 hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5 mr-1.5" />
                        {t.btnClosed}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}