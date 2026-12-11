import { BASE_URL, fetchWithAuth } from "./client";
import type { TicketCategory } from "./ticketCategories";

export interface ReactionItem {
  emoji: string;
  userIds: string[];
}

export interface ReplyTargetInfo {
  id: string | number;
  senderName: string;
  content: string;
  fileName?: string;
  isVoiceNote?: boolean;
}

export interface TicketComment {
  id: number | string;
  ticketId: number | string;
  userId?: number | string;
  user_id?: number | string;
  content: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  created_at: string;
  is_edited?: boolean;
  is_me?: boolean;
  sender_role?: string;
  replyTo?: ReplyTargetInfo | null;
  reactions?: ReactionItem[];
  user?: {
    id?: number | string;
    fullName?: string;
    username?: string;
    role?: any;
    is_me?: boolean;
  };
}

export interface Ticket {
  id: number | string;
  ticketNumber: string;
  title: string;
  description: string;
  status:
    | "OPEN"
    | "PENDING"
    | "IN PROGRESS"
    | "WAITING FOR USER"
    | "RESOLVED"
    | "CLOSED"
    | "CANCELLED"
    | string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | string;
  categoryId?: number;
  departmentId?: number | null;
  requesterId?: number;
  assigneeId?: number | null;
  takenAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  requester?: {
    id?: number | string;
    fullName?: string;
    username?: string;
    email?: string;
  };
  assignee?: {
    id?: number | string;
    fullName?: string;
    username?: string;
  } | null;
  category?: TicketCategory | { id?: number | string; name: string };
  department?: any;
  comments?: TicketComment[];
}

function normalizeTicketStatus(status: any): string {
  const clean = String(status || "")
    .toUpperCase()
    .trim()
    .replace(/_/g, " ");
  if (clean === "CANCELED") return "CANCELLED";
  return clean;
}

function extractTicketsArray(json: any): Ticket[] {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.data?.tickets)) return json.data.tickets;
  if (Array.isArray(json?.tickets)) return json.tickets;
  return [];
}

function extractRoleString(userObj: any, fallbackRole?: string): string {
  if (fallbackRole) return String(fallbackRole).toLowerCase();
  const r = userObj?.role;
  if (typeof r === "string") return r.toLowerCase();
  if (r && typeof r === "object") {
    return String(r.name || r.roleName || r.code || "").toLowerCase();
  }
  return "";
}

export function normalizeMessage(
  raw: any,
  ticketId: string | number
): TicketComment {
  const userObj = raw.user || raw.sender || raw.author || {};
  let rawContent: string = raw.content ?? raw.message ?? "";

  const extractedFileName: string | undefined =
    raw.file_name ?? raw.fileName ?? undefined;

  const attachMatch = rawContent.match(/\[File Attached:\s*([^\]]+)\]/i);
  if (attachMatch) {
    rawContent = rawContent.replace(attachMatch[0], "").trim();
  }

  const detectedRole = extractRoleString(
    userObj,
    raw.sender_role ?? raw.senderRole
  );

  const inferredFileType =
    raw.file_type ??
    raw.fileType ??
    (extractedFileName && /^voice-note-/i.test(extractedFileName)
      ? "audio/webm"
      : undefined);

  return {
    id: raw.id,
    ticketId: raw.ticketId ?? raw.ticket_id ?? ticketId,
    userId: raw.userId ?? raw.user_id ?? userObj.id,
    user_id: raw.user_id ?? raw.userId ?? userObj.id,
    content: rawContent,
    file_url: raw.file_url ?? raw.fileUrl ?? undefined,
    file_name: extractedFileName,
    file_type: inferredFileType,
    created_at:
      raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
    is_edited: Boolean(raw.is_edited ?? raw.isEdited),
    is_me: Boolean(raw.is_me),
    sender_role: detectedRole || undefined,
    replyTo: raw.replyTo ?? null,
    reactions: Array.isArray(raw.reactions) ? raw.reactions : [],
    user: {
      id: userObj.id ?? raw.userId ?? raw.user_id,
      fullName:
        userObj.fullName ||
        userObj.full_name ||
        userObj.username ||
        raw.userName ||
        undefined,
      username: userObj.username,
      role: userObj.role || detectedRole || undefined,
      is_me: Boolean(userObj.is_me ?? raw.is_me),
    },
  };
}

async function parseSafeJson(response: Response) {
  if (response.status === 204) return {};
  const text = await response.text();
  if (!text || !text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Respons server bukan format JSON yang valid");
  }
}

async function safeFetch(path: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const isFormData = options.body instanceof FormData;
  return fetchWithAuth(url, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers as Record<string, string>),
    },
  });
}

// ==========================================
// TICKET API SERVICES (PURE SERVER DATABASE)
// ==========================================

export async function getTickets(): Promise<Ticket[]> {
  const response = await safeFetch("/tickets?limit=500");
  if (!response.ok) {
    const err = await parseSafeJson(response).catch(() => ({}));
    throw new Error(err.message || "Gagal memuat daftar tiket dari server");
  }
  const json = await parseSafeJson(response);
  const extracted = extractTicketsArray(json).map((t) => ({
    ...t,
    status: normalizeTicketStatus(t.status),
  }));

  extracted.sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    if (timeA !== timeB) return timeB - timeA;
    return Number(b.id) - Number(a.id);
  });

  return extracted;
}

export async function getTicketByID(id: string | number): Promise<Ticket> {
  const response = await safeFetch(`/tickets/${id}`);
  if (!response.ok) {
    const err = await parseSafeJson(response).catch(() => ({}));
    throw new Error(err.message || "Gagal memuat detail tiket");
  }
  const json = await parseSafeJson(response);
  const data = json?.data || json;
  return {
    ...data,
    status: normalizeTicketStatus(data.status),
  };
}

export async function createTicket(ticket: any) {
  const response = await safeFetch("/tickets", {
    method: "POST",
    body: JSON.stringify(ticket),
  });
  if (!response.ok) {
    const err = await parseSafeJson(response).catch(() => ({}));
    throw new Error(err.message || "Gagal membuat tiket");
  }
  const res = await parseSafeJson(response);
  window.dispatchEvent(new Event("tickets-updated"));
  return res;
}

export async function takeTicket(id: number | string): Promise<Ticket> {
  const response = await safeFetch(`/tickets/${id}/take`, {
    method: "POST",
  });
  const res = await parseSafeJson(response);
  if (!response.ok && response.status !== 409) {
    throw new Error(res.message || "Gagal mengambil (Take) tiket");
  }
  window.dispatchEvent(new Event("tickets-updated"));
  const data = res?.data || res;
  return {
    ...data,
    status: normalizeTicketStatus(data.status),
  };
}

export async function updateTicket(id: number | string, ticket: any) {
  const cleanPayload: Record<string, any> = {};
  if (ticket.status !== undefined) {
    cleanPayload.status = normalizeTicketStatus(ticket.status);
  }
  if (ticket.priority !== undefined) cleanPayload.priority = ticket.priority;
  if (ticket.assigneeId !== undefined)
    cleanPayload.assigneeId = ticket.assigneeId;
  if (ticket.categoryId !== undefined)
    cleanPayload.categoryId = ticket.categoryId;
  if (ticket.departmentId !== undefined)
    cleanPayload.departmentId = ticket.departmentId;
  if (ticket.title !== undefined) cleanPayload.title = ticket.title;
  if (ticket.description !== undefined)
    cleanPayload.description = ticket.description;
  if (ticket.resolvedAt !== undefined)
    cleanPayload.resolvedAt = ticket.resolvedAt;
  if (ticket.closedAt !== undefined) cleanPayload.closedAt = ticket.closedAt;

  const response = await safeFetch(`/tickets/${id}`, {
    method: "PUT",
    body: JSON.stringify(cleanPayload),
  });

  const res = await parseSafeJson(response);
  if (!response.ok) {
    throw new Error(res.message || "Gagal memperbarui status tiket");
  }
  window.dispatchEvent(new Event("tickets-updated"));
  return res;
}

export async function deleteTicket(_id: number | string) {
  throw new Error(
    "Fitur hapus tiket telah dinonaktifkan untuk menjaga riwayat data."
  );
}

// ==========================================
// CHAT, REACTIONS & MEDIA API SERVICES
// ==========================================

export async function fetchTicketMessages(
  ticketId: string | number
): Promise<TicketComment[]> {
  const ticketDetail = await getTicketByID(ticketId);
  const rawComments = ticketDetail?.comments || [];
  const normalized = Array.isArray(rawComments)
    ? rawComments.map((m: any) => normalizeMessage(m, ticketId))
    : [];

  return normalized.sort((a, b) => {
    const timeA = new Date(a.created_at).getTime();
    const timeB = new Date(b.created_at).getTime();
    if (timeA !== timeB) return timeA - timeB;
    return Number(a.id) - Number(b.id);
  });
}

export async function addTicketComment(
  id: number | string,
  data: any,
  _currentUser?: any,
  replyToId?: number | string | null
): Promise<TicketComment> {
  let content = "";
  let attachedFile: File | Blob | null = null;
  let fileName = "";
  let effectiveReplyId = replyToId;

  if (data instanceof FormData) {
    content = (data.get("content") as string) || "";
    const fileEntry = data.get("file");
    if (fileEntry && fileEntry instanceof Blob) {
      attachedFile = fileEntry;
      fileName =
        fileEntry instanceof File && fileEntry.name
          ? fileEntry.name
          : `voice-note-${Date.now()}.webm`;
    }
    if (!effectiveReplyId && data.get("replyToId")) {
      effectiveReplyId = String(data.get("replyToId"));
    }
  } else if (typeof data === "string") {
    content = data;
  } else if (data && typeof data === "object") {
    content = data.content || "";
    if (data.file) {
      attachedFile = data.file;
      fileName = data.file.name || `attachment-${Date.now()}`;
    }
    if (data.replyToId) effectiveReplyId = data.replyToId;
  }

  let response: Response;
  if (attachedFile) {
    const fd = new FormData();
    fd.append("content", content);
    fd.append("file", attachedFile, fileName);
    if (effectiveReplyId) {
      fd.append("replyToId", String(effectiveReplyId));
    }
    response = await safeFetch(`/tickets/${id}/comments`, {
      method: "POST",
      body: fd,
    });
  } else {
    response = await safeFetch(`/tickets/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({
        content,
        ...(effectiveReplyId ? { replyToId: Number(effectiveReplyId) } : {}),
      }),
    });
  }

  const json = await parseSafeJson(response);
  if (!response.ok) {
    throw new Error(json.message || "Gagal mengirim pesan");
  }

  window.dispatchEvent(new Event("chat-messages-updated"));
  return normalizeMessage(json?.data || json, id);
}

export async function editTicketMessage(
  messageId: number | string,
  content: string,
  ticketId: number | string
) {
  const response = await safeFetch(
    `/tickets/${ticketId}/comments/${messageId}`,
    {
      method: "PUT",
      body: JSON.stringify({ content }),
    }
  );
  const json = await parseSafeJson(response);
  if (!response.ok) {
    throw new Error(json.message || "Gagal mengedit pesan");
  }
  window.dispatchEvent(new Event("chat-messages-updated"));
  return normalizeMessage(json?.data || json, ticketId);
}

export async function deleteTicketMessage(
  messageId: number | string,
  ticketId: number | string,
  mode: "everyone" | "me" = "everyone"
) {
  const response = await safeFetch(
    `/tickets/${ticketId}/comments/${messageId}?mode=${mode}`,
    {
      method: "DELETE",
    }
  );
  const json = await parseSafeJson(response);
  if (!response.ok) {
    throw new Error(json.message || "Gagal menghapus pesan");
  }
  window.dispatchEvent(new Event("chat-messages-updated"));
  return true;
}

export async function toggleCommentReaction(
  ticketId: number | string,
  messageId: number | string,
  emoji: string
): Promise<TicketComment> {
  const response = await safeFetch(
    `/tickets/${ticketId}/comments/${messageId}/reactions`,
    {
      method: "POST",
      body: JSON.stringify({ emoji }),
    }
  );
  const json = await parseSafeJson(response);
  if (!response.ok) {
    throw new Error(json.message || "Gagal menyimpan reaksi emoticon");
  }
  window.dispatchEvent(new Event("chat-messages-updated"));
  return normalizeMessage(json?.data || json, ticketId);
}