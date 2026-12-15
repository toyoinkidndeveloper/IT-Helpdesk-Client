import { BASE_URL, fetchWithAuth } from "@/services/api/client";

export type TicketActionType =
  | "TAKE"
  | "DONE"
  | "CLOSE"
  | "STATUS_UPDATE"
  | "REOPEN"
  | "CANCEL"
  | "CREATED"
  | "COMMENT";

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

let serverNotificationsCache: TicketActivityNotification[] = [];

function translateStatusWord(
  rawStatus: string,
  lang: SupportedNotifLang
): string {
  const clean = String(rawStatus || "")
    .trim()
    .replace(/\.$/, "")
    .toUpperCase();

  if (clean === "OPEN") {
    if (lang === "ja") return "未対応 (OPEN)";
    if (lang === "en") return "OPEN";
    return "BELUM DIPROSES (OPEN)";
  }
  if (clean === "IN PROGRESS" || clean === "PENDING") {
    if (lang === "ja") return "進行中 (IN PROGRESS)";
    if (lang === "en") return "IN PROGRESS";
    return "DALAM PROSES (IN PROGRESS)";
  }
  if (clean === "RESOLVED" || clean === "DONE") {
    if (lang === "ja") return "解決済み (RESOLVED)";
    if (lang === "en") return "RESOLVED";
    return "SELESAI (RESOLVED)";
  }
  if (clean === "CLOSED") {
    if (lang === "ja") return "完了 (CLOSED)";
    if (lang === "en") return "CLOSED";
    return "DITUTUP (CLOSED)";
  }
  if (clean === "CANCELLED" || clean === "CANCELED") {
    if (lang === "ja") return "キャンセル済み (CANCELLED)";
    if (lang === "en") return "CANCELLED";
    return "DIBATALKAN (CANCELLED)";
  }
  return String(rawStatus || "").trim();
}

export function translateActorRole(
  rawRole: string,
  lang: SupportedNotifLang
): string {
  const clean = String(rawRole || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (clean === "superadmin" || clean === "superadministrator") {
    if (lang === "ja") return "スーパー管理者";
    return "Superadmin";
  }
  if (
    ["admin", "systemadmin", "administrator", "itadmin"].includes(clean)
  ) {
    if (lang === "ja") return "管理者";
    return "Admin";
  }
  if (lang === "ja") return "ユーザー";
  if (lang === "id") return "Pengguna";
  return "User";
}

function translateCoreDetail(
  rawDetail: string,
  lang: SupportedNotifLang,
  actionType?: TicketActionType
): string {
  const trimmed = String(rawDetail || "").trim();

  // 1. Notifikasi tiket baru dibuat ("Ticket TKT-xxx has been created")
  const createdMatch = trimmed.match(
    /^(?:Ticket|Tiket)\s+([A-Z0-9-]+)\s+(?:has been created|telah dibuat)(?:\s+(?:by|oleh)\s+(.+?))?\.?$/i
  );
  if (createdMatch) {
    const tkt = createdMatch[1];
    if (lang === "ja") return `チケット ${tkt} が作成されました`;
    if (lang === "en") return `Ticket ${tkt} has been created`;
    return `Tiket ${tkt} telah dibuat`;
  }

  // 2. Notifikasi komentar baru ("user added a comment on ticket TKT-xxx.")
  const commentMatch = trimmed.match(
    /^(.+?)\s+(?:added a comment on ticket|menambahkan komentar pada tiket)\s+([A-Z0-9-]+)\.?$/i
  );
  if (commentMatch) {
    const commenter = commentMatch[1].trim();
    const tkt = commentMatch[2].trim();
    if (lang === "ja") {
      return `${commenter} がチケット ${tkt} にコメントを追加しました`;
    }
    if (lang === "en") {
      return `${commenter} added a comment on ticket ${tkt}`;
    }
    return `${commenter} menambahkan komentar pada tiket ${tkt}`;
  }

  // 3. Notifikasi penugasan tiket ("Ticket TKT-xxx assigned to ...")
  const assignMatch = trimmed.match(
    /^(?:(?:Ticket|Tiket)\s+([A-Z0-9-]+)\s+)?(?:has been\s+)?(?:assigned to|ditugaskan kepada)\s+(.+?)\.?$/i
  );
  if (assignMatch) {
    const tkt = assignMatch[1] ? `${assignMatch[1]} ` : "";
    const assignee = assignMatch[2].trim();
    if (lang === "ja") {
      return `チケット ${tkt}が ${assignee} に割り当てられました`;
    }
    if (lang === "en") {
      return `Ticket ${tkt}assigned to ${assignee}`;
    }
    return `Tiket ${tkt}ditugaskan kepada ${assignee}`;
  }

  // 4. Konfirmasi Selesai (DONE / RESOLVED)
  if (
    actionType === "DONE" ||
    /tiket dikonfirmasi selesai|ticket confirmed as completed|チケットが完了/i.test(
      trimmed
    )
  ) {
    if (lang === "ja") {
      return "チケットが完了 (解決済み) として確認されました";
    }
    if (lang === "en") {
      return "Ticket confirmed as COMPLETED (Done / Resolved)";
    }
    return "Tiket dikonfirmasi SELESAI (Done / Resolved)";
  }

  // 5. Konfirmasi Ditutup (CLOSE / CLOSED)
  const closeMatch = trimmed.match(
    /^(?:tiket dikonfirmasi ditutup|ticket confirmed as closed|チケットがクローズ(?:\s*完了)?\s*として確認されました)(?:\s*[-–]\s*(?:catatan|note|メモ)[:：]\s*(.+))?$/i
  );
  if (actionType === "CLOSE" || closeMatch) {
    const note = closeMatch?.[1]?.trim();
    if (lang === "ja") {
      return note
        ? `チケットがクローズ (完了) として確認されました - メモ: ${note}`
        : "チケットがクローズ (完了) として確認されました";
    }
    if (lang === "en") {
      return note
        ? `Ticket confirmed as CLOSED - Note: ${note}`
        : "Ticket confirmed as CLOSED";
    }
    return note
      ? `Tiket dikonfirmasi DITUTUP (Closed) - Catatan: ${note}`
      : "Tiket dikonfirmasi DITUTUP (Closed)";
  }

  // 6. Konfirmasi Take Tiket (TAKE)
  if (
    actionType === "TAKE" ||
    /tiket diambil|ticket taken and handling started|チケットを担当し、対応を開始しました/i.test(
      trimmed
    )
  ) {
    if (lang === "ja") return "チケットを担当し、対応を開始しました";
    if (lang === "en") return "Ticket taken and handling started";
    return "Tiket diambil (Take) dan mulai ditangani";
  }

  // 7. Pembatalan Tiket (CANCEL)
  if (
    actionType === "CANCEL" ||
    /ajuan tiket dibatalkan|ticket request was cancelled|dibatalkan oleh pengguna|cancelled by user|チケット申請がユーザーによりキャンセル/i.test(
      trimmed
    )
  ) {
    if (lang === "ja") {
      return "チケット申請がユーザーによりキャンセルされました";
    }
    if (lang === "en") return "Ticket request was cancelled by user";
    return "Ajuan tiket dibatalkan oleh pengguna";
  }

  // 8. Buka Kembali Tiket (REOPEN)
  if (
    actionType === "REOPEN" ||
    /reopen|dibuka kembali|再開/i.test(trimmed)
  ) {
    if (lang === "ja") return "チケットが再開 (Reopen) されました";
    if (lang === "en") return "Ticket was reopened";
    return "Tiket dibuka kembali (Reopen)";
  }

  // 9. Pembaruan Status Tiket
  const statusMatch = trimmed.match(
    /^(?:status tiket diperbarui menjadi|ticket status updated to|(?:ticket|tiket)\s+[A-Z0-9-]+\s+status\s+(?:changed|updated)\s+to|チケットのステータスが更新されました[:：])\s*(.+?)(?:\s*\((?:prioritas|priority|優先度)[:：]\s*(.+?)\))?\.?$/i
  );
  if (statusMatch) {
    const translatedStatus = translateStatusWord(statusMatch[1], lang);
    const prioVal = statusMatch[2]?.trim();
    if (lang === "ja") {
      return prioVal
        ? `チケットのステータスが更新されました: ${translatedStatus} (優先度: ${prioVal})`
        : `チケットのステータスが更新されました: ${translatedStatus}`;
    }
    if (lang === "en") {
      return prioVal
        ? `Ticket status updated to ${translatedStatus} (Priority: ${prioVal})`
        : `Ticket status updated to ${translatedStatus}`;
    }
    return prioVal
      ? `Status tiket diperbarui menjadi ${translatedStatus} (Prioritas: ${prioVal})`
      : `Status tiket diperbarui menjadi ${translatedStatus}`;
  }

  return trimmed;
}

export function translateTicketSystemText(
  rawText: string,
  lang: SupportedNotifLang,
  actionType?: TicketActionType
): string {
  if (!rawText) return "";
  const trimmed = String(rawText).trim();

  const chatHeaderMatch = trimmed.match(
    /^\[(?:Konfirmasi|Confirmation|確認[:：]?)\s*([^\]]+)\]\s*(.+)$/i
  );
  if (chatHeaderMatch) {
    const roleLabel = chatHeaderMatch[1].trim();
    const bodyPart = chatHeaderMatch[2].trim();

    let rawDetail = bodyPart;
    let actorPart = "";

    const jaActorMatch = bodyPart.match(/^(.+?)\s*\(担当者[:：]\s*(.+?)\)$/);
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
        return `[確認: ${roleLabel}] ${translatedDetail} (担当者: ${actorPart})`;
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

export function getUserNotifKey(user: any): string {
  const id = user?.id ?? user?.userId ?? user?.username ?? user?.email;
  return id ? String(id).trim().toLowerCase() : "guest";
}

export function getUserRoleNormalized(user: any): string {
  if (!user) return "";
  const r = user.role;
  let raw = "";
  if (typeof r === "string") {
    raw = r;
  } else if (typeof r === "object" && r !== null) {
    raw = r.name || r.roleName || r.code || r.slug || "";
  } else if (typeof user.roleName === "string") {
    raw = user.roleName;
  } else if (Array.isArray(user.roles) && user.roles.length > 0) {
    const first = user.roles[0];
    raw =
      typeof first === "string"
        ? first
        : first?.name || first?.role?.name || "";
  }
  return String(raw).toLowerCase().replace(/[\s_-]/g, "");
}

export function isStaffRole(user: any): boolean {
  const clean = getUserRoleNormalized(user);
  return [
    "admin",
    "superadmin",
    "systemadmin",
    "administrator",
    "itadmin",
    "superadministrator",
  ].includes(clean);
}

export function formatActorRoleLabel(user: any): string {
  const clean = getUserRoleNormalized(user);
  if (clean === "superadmin" || clean === "superadministrator") {
    return "Superadmin";
  }
  if (
    ["admin", "systemadmin", "administrator", "itadmin"].includes(clean)
  ) {
    return "Admin";
  }
  return "User";
}

function mapDbNotificationToActivity(
  row: any,
  userKey: string
): TicketActivityNotification {
  const safeRow = row && typeof row === "object" ? row : {};
  const titleStr = String(safeRow.title || "").trim();
  const msgStr = String(safeRow.message || "").trim();
  const linkStr = String(safeRow.link || "").trim();

  // Ekstrak nomor tiket dari [TKT-...] atau teks pesan
  const bracketNumMatch = titleStr.match(/\[([^\]]+)\]/);
  const inlineNumMatch = `${titleStr} ${msgStr}`.match(
    /\b(TKT-\d+(?:-\d+)?)\b/i
  );
  const ticketIdMatch = linkStr.match(/\/(\d+)(?:\?|$)/);
  const ticketId = ticketIdMatch
    ? Number(ticketIdMatch[1])
    : safeRow.ticketId ?? safeRow.id ?? 0;
  const ticketNumber = bracketNumMatch
    ? bracketNumMatch[1]
    : inlineNumMatch
    ? inlineNumMatch[1].toUpperCase()
    : `TKT-${ticketId}`;

  // Deteksi jenis aksi
  let actionType: TicketActionType = "STATUS_UPDATE";
  if (/taken|diambil/i.test(`${titleStr} ${msgStr}`)) {
    actionType = "TAKE";
  } else if (/resolved|completed|selesai|done/i.test(`${titleStr} ${msgStr}`)) {
    actionType = "DONE";
  } else if (/closed|ditutup/i.test(`${titleStr} ${msgStr}`)) {
    actionType = "CLOSE";
  } else if (/reopen|dibuka kembali/i.test(`${titleStr} ${msgStr}`)) {
    actionType = "REOPEN";
  } else if (/cancel|dibatalkan/i.test(`${titleStr} ${msgStr}`)) {
    actionType = "CANCEL";
  } else if (/added a comment|menambahkan komentar/i.test(msgStr)) {
    actionType = "COMMENT";
  } else if (/has been created|telah dibuat/i.test(msgStr)) {
    actionType = "CREATED";
  }

  let detailText = msgStr;
  let actorName = "User";
  let actorRole = "User";

  // Pola 1: "... oleh Nama (Admin/Superadmin/User)"
  const staffActorMatch = msgStr.match(
    /^(.*?)\s+(?:oleh|by)\s+(.+?)\s*\((Admin|Superadmin|User|System Admin)\)\.?$/i
  );
  // Pola 2: "<username> added a comment on ticket TKT-..."
  const commentActorMatch = msgStr.match(
    /^(.+?)\s+(?:added a comment on ticket|menambahkan komentar pada tiket)\s+[A-Z0-9-]+\.?$/i
  );
  // Pola 3: "Ticket TKT-... has been created by <username>."
  const createdByMatch = msgStr.match(
    /^(?:Ticket|Tiket)\s+[A-Z0-9-]+\s+(?:has been created|telah dibuat)\s+(?:by|oleh)\s+(.+?)\.?$/i
  );

  if (staffActorMatch) {
    detailText = staffActorMatch[1].trim();
    actorName = staffActorMatch[2].trim().replace(/\.$/, "");
    actorRole = staffActorMatch[3].trim();
  } else if (commentActorMatch) {
    actorName = commentActorMatch[1].trim().replace(/\.$/, "");
    actorRole = /admin/i.test(actorName) ? "Admin" : "User";
  } else if (createdByMatch) {
    actorName = createdByMatch[1].trim().replace(/\.$/, "");
    actorRole = /admin/i.test(actorName) ? "Admin" : "User";
  }

  const rawDate = safeRow.createdAt || safeRow.created_at;
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const safeCreatedAt =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : new Date().toISOString();

  return {
    id: String(safeRow.id ?? `notif-${Date.now()}-${Math.random()}`),
    ticketId,
    ticketNumber,
    ticketTitle:
      titleStr.replace(/^\[[^\]]+\]\s*/, "") || ticketNumber,
    actionType,
    actorName,
    actorRole,
    detailText,
    createdAt: safeCreatedAt,
    readBy: safeRow.isRead ? [userKey] : [],
  };
}

export async function syncNotificationsFromServer(
  user?: any
): Promise<TicketActivityNotification[]> {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/notifications`);
    if (!res.ok) return serverNotificationsCache;
    const json = await res.json();
    const rows = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];
    const userKey = getUserNotifKey(user);
    const mapped = rows
      .filter((r: any) => r && typeof r === "object")
      .map((r: any) => mapDbNotificationToActivity(r, userKey));
    serverNotificationsCache = mapped;
    return mapped;
  } catch {
    return serverNotificationsCache;
  }
}

export function getTicketNotifications(): TicketActivityNotification[] {
  return serverNotificationsCache;
}

export function getNotificationsForUser(
  _user: any
): TicketActivityNotification[] {
  return serverNotificationsCache;
}

export async function pushTicketActivityNotification(
  payload: Omit<TicketActivityNotification, "id" | "createdAt" | "readBy">
): Promise<TicketActivityNotification> {
  const entry: TicketActivityNotification = {
    ...payload,
    id: `temp-${Date.now()}`,
    createdAt: new Date().toISOString(),
    readBy: [],
  };
  serverNotificationsCache = [entry, ...serverNotificationsCache.slice(0, 100)];
  window.dispatchEvent(
    new CustomEvent("ticket-activity-notified", { detail: entry })
  );

  try {
    await fetchWithAuth(`${BASE_URL}/notifications/ticket-activity`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    await syncNotificationsFromServer();
  } catch {
    // Abaikan jika gagal sementara
  }

  return entry;
}

export async function markNotificationAsRead(notifId: string, user: any) {
  const userKey = getUserNotifKey(user);
  serverNotificationsCache = serverNotificationsCache.map((n) => {
    if (n.id !== notifId) return n;
    const set = new Set(n.readBy || []);
    set.add(userKey);
    return { ...n, readBy: Array.from(set) };
  });
  window.dispatchEvent(new Event("ticket-activity-notified"));

  if (/^\d+$/.test(String(notifId))) {
    try {
      await fetchWithAuth(`${BASE_URL}/notifications/${notifId}/read`, {
        method: "PUT",
      });
    } catch {
      // Abaikan
    }
  }
}

export async function markAllNotificationsAsRead(user: any) {
  const userKey = getUserNotifKey(user);
  serverNotificationsCache = serverNotificationsCache.map((n) => {
    const set = new Set(n.readBy || []);
    set.add(userKey);
    return { ...n, readBy: Array.from(set) };
  });
  window.dispatchEvent(new Event("ticket-activity-notified"));

  try {
    await fetchWithAuth(`${BASE_URL}/notifications/read-all`, {
      method: "PUT",
    });
  } catch {
    // Abaikan
  }
}