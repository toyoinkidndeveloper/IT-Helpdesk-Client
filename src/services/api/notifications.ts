import { fetchWithAuth, BASE_URL } from "./client";

export interface Notification {
  id: number;
  userId: number;
  ticketId?: number | string;
  ticket_id?: number | string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export async function getNotifications(): Promise<Notification[]> {
  const response = await fetchWithAuth(`${BASE_URL}/notifications`);
  if (!response.ok) throw new Error("Failed to fetch notifications");
  return response.json();
}

export async function markAsRead(id: number | "all"): Promise<void> {
  const response = await fetchWithAuth(`${BASE_URL}/notifications/${id}/read`, {
    method: "PUT",
  });
  if (!response.ok) throw new Error("Failed to mark as read");
}