export type TicketActionType =
  | "TAKE"
  | "DONE"
  | "CLOSE"
  | "STATUS_UPDATE"
  | "REOPEN";

export interface TicketActivityNotification {
  id: string;
  ticketId: string | number;
  ticketNumber: string;
  ticketTitle: string;
  actionType: TicketActionType;
  actorId?: string | number;
  actorName: string;
  actorRole: "Admin" | "Superadmin" | "User" | string;
  requesterId?: string | number;
  requesterUsername?: string;
  detailText: string;
  createdAt: string;
  readBy: string[];
}

export type SupportedNotifLang = "en" | "id" | "ja";

const NOTIF_STORAGE_KEY = "ticket_activity_notifications_v1";

function translateCoreDetail(
  rawDetail: string,
  lang: SupportedNotifLang,
  actionType?: TicketActionType
): string {
  const trimmed = rawDetail.trim();

  // 1. Tiket Selesai (Done / Resolved)
  if (
    actionType === "DONE" ||
    /tiket dikonfirmasi selesai|ticket confirmed as completed|チケットが完了（解決済み）/i.test(
      trimmed
    )
  ) {
    if (lang === "ja") return "チケットが完了（解決済み）として確認されました";
    if (lang === "en") return "Ticket confirmed as COMPLETED (Done / Resolved)";
    return "Tiket dikonfirmasi SELESAI (Done / Resolved)";
  }

  // 2. Tiket Ditutup (Close) + opsional catatan
  const closeMatch = trimmed.match(
    /^(?:tiket dikonfirmasi ditutup \(closed\)|ticket confirmed as closed|チケットがクローズ（完了）として確認されました)(?:\s*[—-]\s*(?:catatan|note|メモ)[:：]\s*(.+))?$/i
  );
  if (actionType === "CLOSE" || closeMatch) {
    const note = closeMatch?.[1]?.trim();
    if (lang === "ja") {
      return note
        ? `チケットがクローズ（完了）として確認されました — メモ: ${note}`
        : "チケットがクローズ（完了）として確認されました";
    }
    if (lang === "en") {
      return note
        ? `Ticket confirmed as CLOSED — Note: ${note}`
        : "Ticket confirmed as CLOSED";
    }
    return note
      ? `Tiket dikonfirmasi DITUTUP (Closed) — Catatan: ${note}`
      : "Tiket dikonfirmasi DITUTUP (Closed)";
  }

  // 3. Tiket Diambil (Take)
  if (
    actionType === "TAKE" ||
    /tiket diambil \(take\)|ticket taken and handling started|チケットを担当し、対応を開始しました/i.test(
      trimmed
    )
  ) {
    if (lang === "ja") return "チケットを担当し、対応を開始しました";
    if (lang === "en") return "Ticket taken and handling started";
    return "Tiket diambil (Take) dan mulai ditangani";
  }

  // 4. Pembaruan Status & Prioritas
  const statusMatch = trimmed.match(
    /^(?:status tiket diperbarui menjadi|ticket status updated to|チケットのステータスが更新されました[:：])\s*(.+?)\s*\((?:prioritas\vert{}priority\vert{}優先度)[:：]\s*(.+?)\)$/i
  );
  if (statusMatch) {
    const statusVal = statusMatch[1].trim();
    const prioVal = statusMatch[2].trim();
    if (lang === "ja") {
      return `チケットのステータスが更新されました: ${statusVal} (優先度: ${prioVal})`;
    }
    if (lang === "en") {
      return `Ticket status updated to ${statusVal} (Priority: ${prioVal})`;
    }
    return `Status tiket diperbarui menjadi ${statusVal} (Prioritas: ${prioVal})`;
  }

  return trimmed;
}

/**
 * Menerjemahkan teks sistem konfirmasi tiket (baik untuk bubble chat maupun popup log notifikasi)
 * agar otomatis mengikuti bahasa yang dipilih pengguna (EN / ID / JA).
 */
export function translateTicketSystemText(
  rawText: string,
  lang: SupportedNotifLang,
  actionType?: TicketActionType
): string {
  if (!rawText) return "";
  const trimmed = rawText.trim();

  // Cek format pesan chat: "[Konfirmasi Admin] <detail> oleh <actor>" / "[Confirmation ...] ... by ..." / "[確認: ...] ...（担当者: ...）"
  const chatHeaderMatch = trimmed.match(
    /^\[(?:Konfirmasi\vert{}Confirmation\vert{}確認[:：]?)\s*([^\]]+)\]\s*(.+)$/i
  );

  if (chatHeaderMatch) {
    const roleLabel = chatHeaderMatch[1].trim();
    const bodyPart = chatHeaderMatch[2].trim();

    let rawDetail = bodyPart;
    let actorPart = "";

    const jaActorMatch = bodyPart.match(/^(.+?)（担当者[:：]\s*(.+?)）$/);
    const stdActorMatch = bodyPart.match(/^(.+?)\s+(?:oleh|by)\s+(.+)$/i);

    if (jaActorMatch) {
      rawDetail = jaActorMatch[1].trim();
      actorPart = jaActorMatch[2].trim();
    } else if (stdActorMatch) {
      rawDetail = stdActorMatch[1].trim();
      actorPart = stdActorMatch[2].trim();
    }

    const translatedDetail = translateCoreDetail(rawDetail, lang, actionType);

    if (actorPart) {
      if (lang === "ja") {
        return `[確認: ${roleLabel}] ${translatedDetail}（担当者: ${actorPart}）`;
      }
      if (lang === "en") {
        return `[Confirmation ${roleLabel}] ${translatedDetail} by ${actorPart}`;
      }
      return `[Konfirmasi ${roleLabel}] ${translatedDetail} oleh ${actorPart}`;
    }

    if (lang === "ja") return `[確認: ${roleLabel}] ${translatedDetail}`;
    if (lang === "en") return `[Confirmation ${roleLabel}] ${translatedDetail}`;
    return `[Konfirmasi ${roleLabel}] ${translatedDetail}`;
  }

  return translateCoreDetail(trimmed, lang, actionType);
}

export function getTicketNotifications(): TicketActivityNotification[] {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTIF_STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function getUserNotifKey(user: any): string {
  const id = user?.id ?? user?.userId ?? user?.username ?? user?.email;
  return id ? String(id).trim().toLowerCase() : "guest";
}

export function getUserRoleNormalized(user: any): string {
  const r = user?.role;
  const raw =
    typeof r === "object"
      ? r?.name || r?.roleName || r?.code || ""
      : String(r || "");
  return raw.toLowerCase().replace(/[\s_-]/g, "");
}

export function isStaffRole(user: any): boolean {
  const clean = getUserRoleNormalized(user);
  return ["admin", "superadmin", "systemadmin", "administrator"].includes(
    clean
  );
}

export function formatActorRoleLabel(user: any): string {
  const clean = getUserRoleNormalized(user);
  if (clean === "superadmin") return "Superadmin";
  if (["admin", "systemadmin", "administrator"].includes(clean))
    return "Admin";
  return "User";
}

export function getNotificationsForUser(
  user: any
): TicketActivityNotification[] {
  const all = getTicketNotifications();
  if (!user) return [];

  // Admin dan Superadmin melihat seluruh konfirmasi aktivitas tiket
  if (isStaffRole(user)) {
    return all;
  }

  // User melihat konfirmasi pada tiket miliknya
  const uid = user?.id ?? user?.userId;
  const uname = String(user?.username || "").toLowerCase();

  return all.filter((item) => {
    if (
      uid !== undefined &&
      uid !== null &&
      item.requesterId !== undefined &&
      item.requesterId !== null &&
      String(item.requesterId) === String(uid)
    ) {
      return true;
    }

    if (
      uname &&
      item.requesterUsername &&
      String(item.requesterUsername).toLowerCase() === uname
    ) {
      return true;
    }

    // Jika metadata requester belum tercatat pada tiket lama, tetap tampilkan agar user terinformasi
    return item.requesterId === undefined && !item.requesterUsername;
  });
}

export function pushTicketActivityNotification(
  payload: Omit<TicketActivityNotification, "id" | "createdAt" | "readBy">
): TicketActivityNotification {
  const entry: TicketActivityNotification = {
    ...payload,
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    readBy: [],
  };

  try {
    const existing = getTicketNotifications();
    const updated = [entry, ...existing].slice(0, 100);
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(
      new CustomEvent("ticket-activity-notified", { detail: entry })
    );
  } catch {
    // Abaikan jika storage penuh
  }

  return entry;
}

export function markNotificationAsRead(notifId: string, user: any) {
  try {
    const userKey = getUserNotifKey(user);
    const existing = getTicketNotifications();
    const updated = existing.map((n) => {
      if (n.id !== notifId) return n;
      const set = new Set(n.readBy || []);
      set.add(userKey);
      return { ...n, readBy: Array.from(set) };
    });
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("ticket-activity-notified"));
  } catch {
    // Abaikan
  }
}

export function markAllNotificationsAsRead(user: any) {
  try {
    const userKey = getUserNotifKey(user);
    const existing = getTicketNotifications();
    const updated = existing.map((n) => {
      const set = new Set(n.readBy || []);
      set.add(userKey);
      return { ...n, readBy: Array.from(set) };
    });
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("ticket-activity-notified"));
  } catch {
    // Abaikan
  }
}