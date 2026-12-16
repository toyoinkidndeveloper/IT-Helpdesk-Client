import {
  putAccessToken,
  getAccessToken,
  putRefreshToken,
  clearAccessToken,
  BASE_URL,
  fetchWithAuth,
} from "./client";
import { translateToastText } from "@/lib/toast";
import type {
  LoginRequest,
  LoginResponse,
  ProfileResponse,
  LogoutResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  ProfileData,
} from "./types";

export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  try {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password } as LoginRequest),
    });

    const data: LoginResponse = await response.json().catch(() => ({
      status: "error",
      message: response.ok
        ? "Login failed"
        : "Terjadi kesalahan pada server",
    }));

    if (data.status === "success" && data.data) {
      const normalizedData = {
        ...data.data,
        departments: Array.isArray(data.data.departments)
          ? data.data.departments.map((dept: any) =>
              typeof dept === "string" ? dept : dept.name
            )
          : [],
      };

      putAccessToken(normalizedData.accessToken);
      putRefreshToken(normalizedData.refreshToken);

      return {
        status: "success",
        message: translateToastText(data.message || "Login successful"),
        data: normalizedData,
      };
    }

    return {
      ...data,
      status: "error",
      message: translateToastText(
        data.message ||
          (!response.ok ? "Terjadi kesalahan pada server" : "Login failed")
      ),
    };
  } catch (error) {
    console.error("Login error:", error);
    const rawMsg =
      error instanceof Error ? error.message : "Login failed";
    return {
      status: "error",
      message: translateToastText(rawMsg),
    };
  }
}

export async function getUserProfile(): Promise<ProfileData | null> {
  try {
    const token = getAccessToken();
    if (!token) return null;

    const response = await fetchWithAuth(`${BASE_URL}/auth/profile`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response || !response.ok) {
      console.warn(
        `Profile fetch failed with status: ${response?.status}`
      );
      return null;
    }

    const data: ProfileResponse = await response.json();

    if (data.status === "success" && data.data) {
      const normalizedData = {
        ...data.data,
        departments: Array.isArray(data.data.departments)
          ? data.data.departments.map((dept: any) => {
              if (typeof dept === "string") {
                return dept;
              } else if (dept.department?.name) {
                return dept.department.name;
              } else if (dept.name) {
                return dept.name;
              }
              return "";
            })
          : [],
        departmentIds: Array.isArray(data.data.departments)
          ? data.data.departments
              .map((dept: any) => {
                if (dept.department?.id) return dept.department.id;
                if (dept.departmentId) return dept.departmentId;
                if (dept.id) return dept.id;
                return null;
              })
              .filter(Boolean)
          : [],
      };

      return normalizedData as ProfileData;
    }

    return null;
  } catch (error) {
    console.error("Get profile error (Network/Server):", error);
    return null;
  }
}

export async function logout(): Promise<LogoutResponse> {
  try {
    const response = await fetchWithAuth(`${BASE_URL}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data: LogoutResponse = await response.json().catch(() => ({
      status: response.ok ? "success" : "error",
      message: response.ok ? "Logged out successfully" : "Logout failed",
    }));

    clearAccessToken();
    return {
      ...data,
      message: translateToastText(data.message),
    };
  } catch (error) {
    console.error("Logout error:", error);
    clearAccessToken();
    const rawMsg =
      error instanceof Error ? error.message : "Logout failed";
    return {
      status: "error",
      message: translateToastText(rawMsg),
    } as LogoutResponse;
  }
}

export async function changePassword(
  oldPassword: string,
  newPassword: string
): Promise<ChangePasswordResponse> {
  try {
    const response = await fetchWithAuth(`${BASE_URL}/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        oldPassword,
        newPassword,
      } as ChangePasswordRequest),
    });

    const data: ChangePasswordResponse = await response.json().catch(() => ({
      status: "error",
      message: "Change password failed",
    }));

    return {
      ...data,
      message: translateToastText(data.message),
      data: data.data
        ? {
            ...data.data,
            errors: Array.isArray(data.data.errors)
              ? data.data.errors.map((err) => translateToastText(err))
              : data.data.errors,
          }
        : data.data,
    };
  } catch (error) {
    console.error("Change password error:", error);
    const rawMsg =
      error instanceof Error ? error.message : "Change password failed";
    return {
      status: "error",
      message: translateToastText(rawMsg),
    } as ChangePasswordResponse;u
  }
}