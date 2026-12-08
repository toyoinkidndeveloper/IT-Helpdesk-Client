import { BASE_URL, fetchWithAuth } from "./client";
import type { TicketCategory } from "./ticketCategories";
import {
  saveMediaToPermanentDB,
  getMediaFromPermanentDB,
} from "@/utils/chatMediaStorage";

export interface TicketComment {
  id: number | string;
  ticketId: number | string;
  userId?: number | string;
  user_id?: number | string;
  content: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  media_key?: string;
  created_at: string;
  is_edited?: boolean;
  is_me?: boolean;
  sender_role?: string;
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

// ============================================================================
// HELPER PENYIMPANAN STATUS & CACHE TIKET PERMANEN (SINKRON USER / ADMIN / SUPERADMIN)
// ============================================================================
const TICKET_OVERRIDES_KEY = "ticket_overrides_permanent";
const SYNCED_TICKETS_CACHE_KEY = "synced_all_tickets_cache";

export function getTicketOverrides(): Record<string, Partial<Ticket>> {
  try {
    const raw = JSON.parse(localStorage.getItem(TICKET_OVERRIDES_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function saveTicketOverride(
  ticketId: string | number,
  patch: Partial<Ticket>
) {
  try {
    const current = getTicketOverrides();
    const key = String(ticketId);
    current[key] = {
      ...(current[key] || {}),
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(TICKET_OVERRIDES_KEY, JSON.stringify(current));

    const customList = JSON.parse(
      localStorage.getItem("custom_tickets") || "[]"
    );
    if (Array.isArray(customList)) {
      const updatedCustom = customList.map((t: any) =>
        String(t.id) === key || String(t.ticketNumber) === key
          ? { ...t, ...patch, updatedAt: new Date().toISOString() }
          : t
      );
      localStorage.setItem("custom_tickets", JSON.stringify(updatedCustom));
    }

    const cachedAll = readSyncedTicketsCache();
    if (cachedAll.length > 0) {
      const updatedCache = cachedAll.map((t) =>
        String(t.id) === key || String(t.ticketNumber) === key
          ? { ...t, ...patch, updatedAt: new Date().toISOString() }
          : t
      );
      localStorage.setItem(
        SYNCED_TICKETS_CACHE_KEY,
        JSON.stringify(updatedCache)
      );
    }

    window.dispatchEvent(new Event("tickets-updated"));
  } catch {
    // Abaikan jika storage penuh
  }
}

function readSyncedTicketsCache(): Ticket[] {
  try {
    const raw = JSON.parse(
      localStorage.getItem(SYNCED_TICKETS_CACHE_KEY) || "[]"
    );
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeSyncedTicketsCache(list: Ticket[]) {
  try {
    if (!Array.isArray(list) || list.length === 0) return;
    const existing = readSyncedTicketsCache();
    const map = new Map<string, Ticket>();
    for (const item of existing) {
      map.set(String(item.id), item);
    }
    for (const item of list) {
      map.set(String(item.id), {
        ...(map.get(String(item.id)) || {}),
        ...item,
      });
    }
    localStorage.setItem(
      SYNCED_TICKETS_CACHE_KEY,
      JSON.stringify(Array.from(map.values()))
    );
  } catch {
    // Abaikan jika storage penuh
  }
}

function extractTicketsArray(json: any): Ticket[] {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.data?.tickets)) return json.data.tickets;
  if (Array.isArray(json?.data?.items)) return json.data.items;
  if (Array.isArray(json?.tickets)) return json.tickets;
  if (Array.isArray(json?.items)) return json.items;
  return [];
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve) => {
    if (file.size > 8 * 1024 * 1024) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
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

  const nestedAttachment =
    raw.attachment ||
    (Array.isArray(raw.attachments) && raw.attachments.length > 0
      ? raw.attachments[0]
      : {});

  let extractedFileName: string | undefined =
    raw.file_name ??
    raw.fileName ??
    raw.attachment_name ??
    raw.attachmentName ??
    nestedAttachment?.file_name ??
    nestedAttachment?.fileName ??
    nestedAttachment?.name ??
    undefined;

  const attachMatch = rawContent.match(/\[File Attached:\s*([^\]]+)\]/i);
  if (attachMatch) {
    if (!extractedFileName) {
      extractedFileName = attachMatch[1].trim();
    }
    rawContent = rawContent.replace(attachMatch[0], "").trim();
  }

  const detectedRole = extractRoleString(
    userObj,
    raw.sender_role ?? raw.senderRole
  );

  const inferredFileType =
    raw.file_type ??
    raw.fileType ??
    raw.attachment_type ??
    raw.attachmentType ??
    nestedAttachment?.file_type ??
    nestedAttachment?.fileType ??
    nestedAttachment?.mimeType ??
    (extractedFileName && /^voice-note-/i.test(extractedFileName)
      ? "audio/webm"
      : undefined);

  return {
    id: raw.id ?? Date.now(),
    ticketId: raw.ticketId ?? raw.ticket_id ?? ticketId,
    userId: raw.userId ?? raw.user_id ?? userObj.id,
    user_id: raw.user_id ?? raw.userId ?? userObj.id,
    content: rawContent,
    file_url:
      raw.file_url ??
      raw.fileUrl ??
      raw.attachment_url ??
      raw.attachmentUrl ??
      nestedAttachment?.url ??
      nestedAttachment?.file_url ??
      nestedAttachment?.fileUrl ??
      undefined,
    file_name: extractedFileName,
    file_type: inferredFileType,
    media_key: raw.media_key ?? raw.mediaKey ?? undefined,
    created_at:
      raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
    is_edited: Boolean(raw.is_edited ?? raw.isEdited),
    is_me: Boolean(raw.is_me),
    sender_role: detectedRole || undefined,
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
    },
  };
}

async function hydrateMediaAttachments(
  messages: TicketComment[],
  ticketId: string | number
): Promise<TicketComment[]> {
  return Promise.all(
    messages.map(async (msg) => {
      if (msg.file_url && !msg.file_url.startsWith("blob:")) {
        return msg;
      }
      if (msg.media_key || msg.file_name) {
        const stored = await getMediaFromPermanentDB(
          msg.media_key,
          ticketId,
          msg.file_name
        );
        if (stored?.objectUrl) {
          return {
            ...msg,
            file_url: stored.objectUrl,
            file_type: msg.file_type || stored.fileType,
            file_name: msg.file_name || stored.fileName,
          };
        }
      }
      return msg;
    })
  );
}

async function parseSafeJson(response: Response) {
  if (response.status === 204) {
    return {};
  }
  const text = await response.text();
  if (!text || !text.trim()) {
    return {};
  }
  if (
    text.trim().startsWith("<!DOCTYPE") ||
    text.trim().startsWith("<html")
  ) {
    throw new Error(
      `Endpoint API tidak mengembalikan JSON (periksa VITE_API_URL: ${BASE_URL}/tickets)`
    );
  }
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

// ============================================================================
// TICKET API SERVICES (SINKRON DATABASE + CACHE LINTAS ROLE TANPA HAPUS TIKET)
// ============================================================================
export async function getTickets(): Promise<Ticket[]> {
  const overrides = getTicketOverrides();
  let serverList: Ticket[] = [];
  let serverSuccess = false;

  const candidatePaths = [
    "/tickets?all=true&limit=500",
    "/tickets?limit=500",
    "/tickets",
  ];

  for (const path of candidatePaths) {
    try {
      const response = await safeFetch(path);
      if (response.ok) {
        const json = await parseSafeJson(response);
        const extracted = extractTicketsArray(json);
        serverSuccess = true;
        if (extracted.length > 0) {
          serverList = extracted;
          break;
        }
      }
    } catch {
      // Lanjut ke kandidat berikutnya
    }
  }

  let localCustomList: Ticket[] = [];
  try {
    const rawCustom = JSON.parse(
      localStorage.getItem("custom_tickets") || "[]"
    );
    if (Array.isArray(rawCustom)) {
      localCustomList = rawCustom;
    }
  } catch {
    localCustomList = [];
  }

  const cachedAll = readSyncedTicketsCache();
  const mergedMap = new Map<string, Ticket>();

  for (const t of cachedAll) {
    mergedMap.set(String(t.id), t);
  }

  for (const t of localCustomList) {
    mergedMap.set(String(t.id), {
      ...(mergedMap.get(String(t.id)) || {}),
      ...t,
    });
  }

  if (serverSuccess && serverList.length > 0) {
    for (const t of serverList) {
      mergedMap.set(String(t.id), {
        ...(mergedMap.get(String(t.id)) || {}),
        ...t,
      });
    }
  }

  const finalList = Array.from(mergedMap.values()).map((t) => {
    const patch =
      overrides[String(t.id)] ||
      (t.ticketNumber ? overrides[String(t.ticketNumber)] : undefined);
    return patch ? { ...t, ...patch } : t;
  });

  finalList.sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    if (timeA !== timeB) return timeB - timeA;
    return Number(b.id) - Number(a.id);
  });

  if (finalList.length > 0) {
    writeSyncedTicketsCache(finalList);
  }

  return finalList;
}

export async function getTicketByID(id: string | number): Promise<Ticket> {
  const overrides = getTicketOverrides();
  const patch = overrides[String(id)];

  try {
    const response = await safeFetch(`/tickets/${id}`);
    if (!response.ok) {
      const err = await parseSafeJson(response).catch(() => ({}));
      throw new Error(err.message || "Failed to fetch ticket detail");
    }
    const json = await parseSafeJson(response);
    const data = json?.data || json;
    const enriched = patch ? { ...data, ...patch } : data;
    writeSyncedTicketsCache([enriched]);
    return enriched;
  } catch (err) {
    const cachedAll = readSyncedTicketsCache();
    const cachedFound = cachedAll.find(
      (t) =>
        String(t.id) === String(id) || String(t.ticketNumber) === String(id)
    );
    if (cachedFound) {
      return patch ? { ...cachedFound, ...patch } : cachedFound;
    }

    const customList = JSON.parse(
      localStorage.getItem("custom_tickets") || "[]"
    );
    const localFound = Array.isArray(customList)
      ? customList.find(
          (t: any) =>
            String(t.id) === String(id) ||
            String(t.ticketNumber) === String(id)
        )
      : null;
    if (localFound) {
      return patch ? { ...localFound, ...patch } : localFound;
    }

    throw err;
  }
}

export async function createTicket(ticket: any) {
  const response = await safeFetch("/tickets", {
    method: "POST",
    body: JSON.stringify(ticket),
  });
  if (!response.ok) {
    const err = await parseSafeJson(response).catch(() => ({
      message: "Failed to create ticket",
    }));
    throw new Error(err.message || "Failed to create ticket");
  }
  const res = await parseSafeJson(response);
  const created = res?.data || res;
  if (created && (created.id || created.title)) {
    writeSyncedTicketsCache([created]);
  }
  window.dispatchEvent(new Event("tickets-updated"));
  return res;
}

export async function updateTicket(id: number | string, ticket: any) {
  saveTicketOverride(id, ticket);

  if (String(id).startsWith("TKT-")) {
    return { id, ...ticket };
  }

  const cleanPayload: Record<string, any> = {};
  if (ticket.status !== undefined) cleanPayload.status = ticket.status;
  if (ticket.priority !== undefined) cleanPayload.priority = ticket.priority;
  if (ticket.assigneeId !== undefined) cleanPayload.assigneeId = ticket.assigneeId;
  if (ticket.categoryId !== undefined) cleanPayload.categoryId = ticket.categoryId;
  if (ticket.departmentId !== undefined) cleanPayload.departmentId = ticket.departmentId;
  if (ticket.title !== undefined) cleanPayload.title = ticket.title;
  if (ticket.description !== undefined) cleanPayload.description = ticket.description;

  const methods: Array<"PUT" | "PATCH"> = ["PUT", "PATCH"];
  for (const method of methods) {
    try {
      const response = await safeFetch(`/tickets/${id}`, {
        method,
        body: JSON.stringify(cleanPayload),
      });
      if (response.ok) {
        const res = await parseSafeJson(response);
        window.dispatchEvent(new Event("tickets-updated"));
        return res;
      }
    } catch {
      // Coba metode berikutnya
    }
  }

  console.warn(
    `Backend API /tickets/${id} mengembalikan error; perubahan disinkronkan via cache lokal.`
  );
  window.dispatchEvent(new Event("tickets-updated"));
  return { id, ...ticket };
}

export async function deleteTicket(_id: number | string) {
  throw new Error(
    "Fitur hapus tiket telah dinonaktifkan untuk menjaga riwayat data."
  );
}

// ============================================================================
// HELPER PENYIMPANAN STATUS HAPUS & EDIT PESAN PERMANEN
// ============================================================================
export function getDeletedForEveryoneIds(
  ticketId: string | number
): Set<string> {
  try {
    const raw = JSON.parse(
      localStorage.getItem(`deleted_everyone_ticket_${ticketId}`) || "[]"
    );
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

export function markDeletedForEveryone(
  ticketId: string | number,
  messageId: string | number
) {
  try {
    const existing = getDeletedForEveryoneIds(ticketId);
    existing.add(String(messageId));
    localStorage.setItem(
      `deleted_everyone_ticket_${ticketId}`,
      JSON.stringify(Array.from(existing))
    );
    window.dispatchEvent(new Event("chat-messages-updated"));
  } catch {
    // Abaikan jika storage penuh
  }
}

function getUserScopeIdentifier(authUser?: any): string {
  const uid =
    authUser?.id ?? authUser?.userId ?? authUser?.username ?? authUser?.email;
  return uid ? String(uid).trim() : "guest";
}

export function getDeletedForMeIds(
  ticketId: string | number,
  authUser?: any
): Set<string> {
  try {
    const userKey = getUserScopeIdentifier(authUser);
    const raw = JSON.parse(
      localStorage.getItem(
        `deleted_for_me_user_${userKey}_ticket_${ticketId}`
      ) || "[]"
    );
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

export function markDeletedForMe(
  ticketId: string | number,
  messageId: string | number,
  authUser?: any
) {
  try {
    const userKey = getUserScopeIdentifier(authUser);
    const existing = getDeletedForMeIds(ticketId, authUser);
    existing.add(String(messageId));
    localStorage.setItem(
      `deleted_for_me_user_${userKey}_ticket_${ticketId}`,
      JSON.stringify(Array.from(existing))
    );
    window.dispatchEvent(new Event("chat-messages-updated"));
  } catch {
    // Abaikan jika storage penuh
  }
}

export function getEditedMessagesMap(
  ticketId: string | number
): Record<string, { content: string; is_edited: boolean }> {
  try {
    const raw = JSON.parse(
      localStorage.getItem(`edited_messages_ticket_${ticketId}`) || "{}"
    );
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function markMessageAsEdited(
  ticketId: string | number,
  messageId: string | number,
  content: string
) {
  try {
    const map = getEditedMessagesMap(ticketId);
    map[String(messageId)] = { content, is_edited: true };
    localStorage.setItem(
      `edited_messages_ticket_${ticketId}`,
      JSON.stringify(map)
    );

    const localCommentsKey = `comments_ticket_${ticketId}`;
    const existing = JSON.parse(localStorage.getItem(localCommentsKey) || "[]");
    if (Array.isArray(existing)) {
      const updated = existing.map((m: any) =>
        String(m.id) === String(messageId)
          ? { ...m, content, is_edited: true }
          : m
      );
      localStorage.setItem(localCommentsKey, JSON.stringify(updated));
    }
    window.dispatchEvent(new Event("chat-messages-updated"));
  } catch {
    // Abaikan jika storage penuh
  }
}

// ============================================================================
// CHAT & MEDIA API SERVICES (SINKRON USER / ADMIN / SUPERADMIN)
// ============================================================================
export async function fetchTicketMessages(
  ticketId: string | number,
  authUser?: any
): Promise<TicketComment[]> {
  const hiddenEveryone = getDeletedForEveryoneIds(ticketId);
  const hiddenForMe = getDeletedForMeIds(ticketId, authUser);
  const editedMap = getEditedMessagesMap(ticketId);

  const applyEditedPatch = (msg: TicketComment): TicketComment => {
    const patched = editedMap[String(msg.id)];
    if (patched) {
      return {
        ...msg,
        content: patched.content,
        is_edited: true,
      };
    }
    return msg;
  };

  const isVisible = (msg: TicketComment) => {
    const idStr = String(msg.id);
    return !hiddenEveryone.has(idStr) && !hiddenForMe.has(idStr);
  };

  const sortByChronological = (list: TicketComment[]) =>
    [...list].sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      if (timeA !== timeB) return timeA - timeB;
      return String(a.id).localeCompare(String(b.id), undefined, {
        numeric: true,
      });
    });

  const localCommentsKey = `comments_ticket_${ticketId}`;
  let localMessages: TicketComment[] = [];
  try {
    const rawLocal = JSON.parse(localStorage.getItem(localCommentsKey) || "[]");
    if (Array.isArray(rawLocal)) {
      localMessages = rawLocal
        .map((m) => applyEditedPatch(normalizeMessage(m, ticketId)))
        .filter((m) => !hiddenEveryone.has(String(m.id)));
    }
  } catch {
    localMessages = [];
  }

  let serverMessages: TicketComment[] = [];
  let fetchedFromServer = false;

  try {
    const response = await safeFetch(`/tickets/${ticketId}/messages`);
    if (response.ok) {
      const json = await parseSafeJson(response);
      const list = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : [];
      serverMessages = list.map((m: any) =>
        applyEditedPatch(normalizeMessage(m, ticketId))
      );
      fetchedFromServer = true;
    }
  } catch {
    // Lanjut cek endpoint detail tiket
  }

  if (!fetchedFromServer) {
    try {
      const ticketDetail = await getTicketByID(ticketId);
      const rawComments =
        ticketDetail?.comments || (ticketDetail as any)?.messages || [];
      if (Array.isArray(rawComments)) {
        serverMessages = rawComments.map((m: any) =>
          applyEditedPatch(normalizeMessage(m, ticketId))
        );
        fetchedFromServer = true;
      }
    } catch (err) {
      console.warn("Gagal memuat pesan dari server, memakai cache lokal:", err);
    }
  }

  if (fetchedFromServer) {
    const enrichedServer = serverMessages.map((sMsg) => {
      const matchedLocal = localMessages.find(
        (lMsg) =>
          String(lMsg.id) === String(sMsg.id) ||
          (sMsg.file_name &&
            lMsg.file_name &&
            sMsg.file_name === lMsg.file_name &&
            Math.abs(
              new Date(sMsg.created_at).getTime() -
                new Date(lMsg.created_at).getTime()
            ) < 60000)
      );

      if (matchedLocal) {
        const useLocalEdited = Boolean(
          matchedLocal.is_edited && !sMsg.is_edited
        );
        return applyEditedPatch({
          ...sMsg,
          content: useLocalEdited ? matchedLocal.content : sMsg.content,
          is_edited: Boolean(sMsg.is_edited || matchedLocal.is_edited),
          sender_role: sMsg.sender_role || matchedLocal.sender_role,
          media_key: sMsg.media_key || matchedLocal.media_key,
          file_name: sMsg.file_name || matchedLocal.file_name,
          file_type: sMsg.file_type || matchedLocal.file_type,
          file_url: sMsg.file_url || matchedLocal.file_url,
          user: {
            ...sMsg.user,
            role: sMsg.user?.role || matchedLocal.user?.role,
          },
        });
      }
      return applyEditedPatch(sMsg);
    });

    const serverIds = new Set(enrichedServer.map((m) => String(m.id)));
    const unsyncedLocal = localMessages.filter(
      (m) =>
        String(m.id).startsWith("local_") &&
        !serverIds.has(String(m.id))
    );

    const merged = sortByChronological(
      [...enrichedServer, unsyncedLocal].filter(
        (m) =>
          !hiddenEveryone.has(String(m.id)) &&
          Boolean(
            m.content?.trim() || m.file_name || m.file_url || m.media_key
          )
      )
    );

    try {
      const lightweightMeta = merged.map(({ file_url, ...rest }) => ({
        ...rest,
        file_url: file_url?.startsWith("blob:") ? undefined : file_url,
      }));
      localStorage.setItem(localCommentsKey, JSON.stringify(lightweightMeta));
    } catch {
      // Abaikan jika penuh
    }

    return hydrateMediaAttachments(merged.filter(isVisible), ticketId);
  }

  return hydrateMediaAttachments(
    sortByChronological(localMessages.filter(isVisible)),
    ticketId
  );
}

export async function addTicketComment(
  id: number | string,
  data: any,
  currentUser?: {
    id?: number | string;
    fullName?: string;
    username?: string;
    role?: any;
  }
): Promise<TicketComment> {
  let content = "";
  let fileName = "";
  let fileUrl = "";
  let inlineDataUrl = "";
  let fileType = "";
  let mediaKey = "";
  let attachedFile: File | Blob | null = null;

  if (data instanceof FormData) {
    content = (data.get("content") as string) || "";
    const fileEntry = data.get("file");
    if (fileEntry && fileEntry instanceof Blob) {
      attachedFile = fileEntry;
      fileName =
        fileEntry instanceof File && fileEntry.name
          ? fileEntry.name
          : `voice-note-${Date.now()}.webm`;
      fileType = fileEntry.type || "audio/webm";

      try {
        const savedMedia = await saveMediaToPermanentDB(
          id,
          fileEntry,
          fileName
        );
        mediaKey = savedMedia.mediaKey;
        fileUrl = savedMedia.objectUrl;
        inlineDataUrl = savedMedia.dataUrl || "";
      } catch {
        inlineDataUrl = await fileToDataUrl(fileEntry);
        fileUrl = inlineDataUrl || URL.createObjectURL(fileEntry);
      }
    }
  } else if (typeof data === "string") {
    content = data;
  } else if (data && typeof data === "object") {
    content = data.content || "";
  }

  const contentForBackend = fileName
    ? content
      ? `${content}\n[File Attached: ${fileName}]`
      : `[File Attached: ${fileName}]`
    : content;

  const senderRole = extractRoleString(currentUser);
  const localCommentsKey = `comments_ticket_${id}`;
  let savedComment: TicketComment | null = null;

  try {
    let response: Response;
    if (attachedFile) {
      const fd = new FormData();
      fd.append("content", contentForBackend);
      fd.append("file", attachedFile, fileName);
      response = await safeFetch(`/tickets/${id}/comments`, {
        method: "POST",
        body: fd,
      });

      // Jika backend menolak multipart/form-data atau format audio, fallback ke JSON agar tetap tersinkron
      if (!response.ok) {
        response = await safeFetch(`/tickets/${id}/comments`, {
          method: "POST",
          body: JSON.stringify({ content: contentForBackend }),
        });
      }
    } else {
      response = await safeFetch(`/tickets/${id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: contentForBackend }),
      });
    }

    if (response.ok) {
      const json = await parseSafeJson(response);
      const rawCreated = json?.data || json;
      const resolvedUrl =
        rawCreated.file_url ||
        rawCreated.fileUrl ||
        inlineDataUrl ||
        fileUrl ||
        undefined;

      savedComment = normalizeMessage(
        {
          ...rawCreated,
          content,
          sender_role: senderRole || undefined,
          file_url: resolvedUrl,
          file_name:
            rawCreated.file_name ||
            rawCreated.fileName ||
            fileName ||
            undefined,
          file_type:
            rawCreated.file_type ||
            rawCreated.fileType ||
            fileType ||
            undefined,
          media_key: mediaKey || undefined,
          user: {
            ...(rawCreated.user || currentUser),
            role: rawCreated.user?.role || currentUser?.role || senderRole,
          },
        },
        id
      );
    }
  } catch (error) {
    console.warn("Backend API gagal dijangkau, menyimpan ke cache lokal:", error);
  }

  if (!savedComment) {
    savedComment = normalizeMessage(
      {
        id: `local_${Date.now()}`,
        ticketId: id,
        userId: currentUser?.id,
        user_id: currentUser?.id,
        content,
        sender_role: senderRole || undefined,
        file_name: fileName || undefined,
        file_url: inlineDataUrl || fileUrl || undefined,
        file_type: fileType || undefined,
        media_key: mediaKey || undefined,
        created_at: new Date().toISOString(),
        user: {
          id: currentUser?.id,
          fullName:
            currentUser?.fullName || currentUser?.username || "Anda",
          username: currentUser?.username,
          role: currentUser?.role || senderRole,
        },
      },
      id
    );
  }

  try {
    const existingComments: TicketComment[] = JSON.parse(
      localStorage.getItem(localCommentsKey) || "[]"
    );
    const filtered = existingComments.filter(
      (c) => String(c.id) !== String(savedComment!.id)
    );
    const persistedUrl =
      inlineDataUrl ||
      (savedComment.file_url && !savedComment.file_url.startsWith("blob:")
        ? savedComment.file_url
        : undefined);

    filtered.push({
      ...savedComment,
      file_url: persistedUrl,
    });
    localStorage.setItem(localCommentsKey, JSON.stringify(filtered));
    window.dispatchEvent(new Event("chat-messages-updated"));
  } catch (e) {
    console.warn("Gagal menyimpan metadata chat:", e);
  }

  return {
    ...savedComment,
    file_url: inlineDataUrl || fileUrl || savedComment.file_url,
  };
}

export async function editTicketMessage(
  messageId: number | string,
  content: string,
  ticketId?: number | string
) {
  if (ticketId !== undefined) {
    markMessageAsEdited(ticketId, messageId, content);
  }

  if (!String(messageId).startsWith("local_")) {
    const candidateEndpoints: Array<{
      path: string;
      method: "PUT" | "PATCH";
    }> = [
      ...(ticketId !== undefined
        ? [
            {
              path: `/tickets/${ticketId}/comments/${messageId}`,
              method: "PUT" as const,
            },
            {
              path: `/tickets/${ticketId}/comments/${messageId}`,
              method: "PATCH" as const,
            },
            {
              path: `/tickets/${ticketId}/messages/${messageId}`,
              method: "PUT" as const,
            },
          ]
        : []),
      { path: `/tickets/comments/${messageId}`, method: "PUT" },
      { path: `/tickets/comments/${messageId}`, method: "PATCH" },
      { path: `/tickets/messages/${messageId}`, method: "PUT" },
      { path: `/tickets/messages/${messageId}`, method: "PATCH" },
    ];

    for (const ep of candidateEndpoints) {
      try {
        const response = await safeFetch(ep.path, {
          method: ep.method,
          body: JSON.stringify({ content, message: content }),
        });
        if (response.ok) {
          return await parseSafeJson(response);
        }
      } catch {
        // Coba endpoint berikutnya
      }
    }
  }

  return { id: messageId, content, is_edited: true };
}

export async function deleteTicketMessage(messageId: number | string) {
  if (!String(messageId).startsWith("local_")) {
    try {
      const response = await safeFetch(`/tickets/messages/${messageId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        return true;
      }
    } catch (error) {
      console.warn("Backend API delete gagal, fallback lokal:", error);
    }
  }
  return true;
}