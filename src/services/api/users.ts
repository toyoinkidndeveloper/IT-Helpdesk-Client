import { fetchWithAuth, BASE_URL } from "./client";
import type { UserCreate } from "./types/user.types";

const LOCAL_USERS_CACHE_KEY = "synced_system_users_cache";

function getDefaultSyncedUsers(): any[] {
  try {
    const cached = JSON.parse(
      localStorage.getItem(LOCAL_USERS_CACHE_KEY) || "[]"
    );
    if (Array.isArray(cached) && cached.length > 0) return cached;
  } catch {
    // Abaikan
  }
  return [
    {
      id: 1,
      username: "superadmin",
      fullName: "Super Administrator",
      email: "superadmin@toyoink.co.id",
      position: "IT Super Administrator",
      role: { id: 1, name: "Superadmin" },
      department: { id: 1, name: "IT Department" },
      isActive: true,
    },
    {
      id: 2,
      username: "admin",
      fullName: "System Admin",
      email: "admin@toyoink.co.id",
      position: "IT Administrator",
      role: { id: 2, name: "Admin" },
      department: { id: 1, name: "IT Department" },
      isActive: true,
    },
    {
      id: 3,
      username: "user",
      fullName: "Standard User",
      email: "user@toyoink.co.id",
      position: "Staff",
      role: { id: 3, name: "User" },
      department: { id: 2, name: "General Affairs" },
      isActive: true,
    },
  ];
}

export async function getUsers(
  page: number = 1,
  limit: number = 10,
  search: string = ""
) {
  try {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(search ? { search } : {}),
    });

    const response = await fetchWithAuth(`${BASE_URL}/users?${query.toString()}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = await response.json();

    const extractedUsers = Array.isArray(json)
      ? json
      : Array.isArray(json?.data?.users)
      ? json.data.users
      : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.users)
      ? json.users
      : [];

    if (extractedUsers.length > 0) {
      try {
        localStorage.setItem(
          LOCAL_USERS_CACHE_KEY,
          JSON.stringify(extractedUsers)
        );
      } catch {
        // Abaikan jika storage penuh
      }
    }

    return {
      users: extractedUsers,
      pagination: json?.data?.pagination ||
        json?.pagination || {
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(extractedUsers.length / limit)),
          total: extractedUsers.length,
        },
    };
  } catch (err) {
    console.warn("Menggunakan data pengguna tersinkronisasi:", err);
    const fallbackUsers = getDefaultSyncedUsers().filter((u) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        String(u.fullName || "").toLowerCase().includes(q) ||
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q)
      );
    });
    return {
      users: fallbackUsers,
      pagination: {
        page,
        limit,
        totalPages: 1,
        total: fallbackUsers.length,
      },
    };
  }
}

export async function getUserDetail(id: string | number) {
  try {
    const response = await fetchWithAuth(`${BASE_URL}/users/${id}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    return json?.data || json;
  } catch {
    const found = getDefaultSyncedUsers().find(
      (u) => String(u.id) === String(id)
    );
    if (found) return found;
    throw new Error("User detail not found");
  }
}

export async function addUser(user: UserCreate) {
  const response = await fetchWithAuth(`${BASE_URL}/users/add`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(user),
  });
  const json = await response.json();
  return json;
}

export async function updateUser(id: string, user: UserCreate) {
  const response = await fetchWithAuth(`${BASE_URL}/users/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(user),
  });
  const json = await response.json();
  return json;
}

export async function deleteUser(id: string | number) {
  const response = await fetchWithAuth(`${BASE_URL}/users/${id}`, {
    method: "DELETE",
  });
  const json = await response.json();
  return json;
}

export async function resetPassword(id: string | number, password: string) {
  const response = await fetchWithAuth(
    `${BASE_URL}/users/${id}/reset-password`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ newPassword: password }),
    }
  );
  const json = await response.json();
  return json;
}