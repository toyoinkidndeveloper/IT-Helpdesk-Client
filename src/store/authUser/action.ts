import {
  login,
  getUserProfile,
  logout as apiLogout,
  changePassword,
} from "@/services/api/auth";
import { getAccessToken, clearAccessToken } from "@/services/api/client";
import type {
  AuthUser,
  SetAuthUserAction,
  UnsetAuthUserAction,
} from "./types";
import { notify, translateToastText } from "@/lib/toast";

export const ActionType = {
  SET_AUTH_USER: "SET_AUTH_USER",
  UNSET_AUTH_USER: "UNSET_AUTH_USER",
} as const;

type Lang = "en" | "id" | "ja";

function getLang(): Lang {
  const saved = localStorage.getItem("dms-qa-language");
  return saved === "en" || saved === "id" || saved === "ja" ? saved : "id";
}

const authToastText: Record<
  Lang,
  {
    loginSuccess: string;
    loginFailed: string;
    logoutSuccess: string;
    logoutFailed: string;
    passwordChanged: string;
    passwordChangeFailed: string;
  }
> = {
  en: {
    loginSuccess: "Login successful",
    loginFailed: "Login failed",
    logoutSuccess: "Logged out successfully",
    logoutFailed: "Logout failed",
    passwordChanged: "Password changed successfully. Please log in again.",
    passwordChangeFailed: "Failed to change password",
  },
  id: {
    loginSuccess: "Login berhasil",
    loginFailed: "Login gagal",
    logoutSuccess: "Berhasil keluar akun",
    logoutFailed: "Gagal keluar akun",
    passwordChanged: "Kata sandi berhasil diubah. Silakan masuk kembali.",
    passwordChangeFailed: "Gagal mengubah kata sandi",
  },
  ja: {
    loginSuccess: "ログインに成功しました",
    loginFailed: "ログインに失敗しました",
    logoutSuccess: "ログアウトに成功しました",
    logoutFailed: "ログアウトに失敗しました",
    passwordChanged: "パスワードが変更されました。再度ログインしてください。",
    passwordChangeFailed: "パスワードの変更に失敗しました",
  },
};

export function setAuthUserActionCreator(
  authUser: AuthUser
): SetAuthUserAction {
  return {
    type: ActionType.SET_AUTH_USER,
    payload: authUser,
  };
}

export function unsetAuthUserActionCreator(): UnsetAuthUserAction {
  return {
    type: ActionType.UNSET_AUTH_USER,
  };
}

export function initAuthUserFromToken() {
  return async (dispatch: (action: unknown) => void) => {
    const token = getAccessToken();
    if (!token) {
      clearAccessToken();
      dispatch(unsetAuthUserActionCreator());
      return;
    }

    try {
      const user = await getUserProfile();
      if (user) {
        dispatch(setAuthUserActionCreator(user as unknown as AuthUser));
      } else {
        clearAccessToken();
        dispatch(unsetAuthUserActionCreator());
      }
    } catch (error) {
      console.error("Failed to initialize user from token:", error);
      clearAccessToken();
      dispatch(unsetAuthUserActionCreator());
    }
  };
}

export function asyncSetAuthUser({
  username,
  password,
}: {
  username: string;
  password: string;
}) {
  return async (dispatch: (action: unknown) => void) => {
    const t = authToastText[getLang()];
    try {
      const result = await login(username, password);
      if (result.status === "success" && result.data) {
        const hasBasicUser = Boolean(
          (result.data as any).id ||
            (result.data as any).username ||
            (result.data as any).role
        );
        const finalUser = (
          hasBasicUser
            ? result.data
            : (await getUserProfile().catch(() => null)) || result.data
        ) as unknown as AuthUser;

        notify.success(t.loginSuccess);
        dispatch(setAuthUserActionCreator(finalUser));
        return { success: true, user: finalUser, message: t.loginSuccess };
      } else {
        const msg = translateToastText(result.message || t.loginFailed);
        notify.error(msg);
        dispatch(unsetAuthUserActionCreator());
        return { success: false, user: null, message: msg };
      }
    } catch (error) {
      const rawMsg =
        error instanceof Error ? error.message : t.loginFailed;
      const msg = translateToastText(rawMsg);
      notify.error(msg);
      dispatch(unsetAuthUserActionCreator());
      return { success: false, user: null, message: msg };
    }
  };
}

export function asyncLogout() {
  return async (dispatch: (action: unknown) => void) => {
    const t = authToastText[getLang()];
    try {
      const result = await apiLogout();
      if (result.status === "success") {
        notify.success(t.logoutSuccess);
      }
    } catch (error) {
      console.error("Logout error:", error);
      notify.error(t.logoutFailed);
    } finally {
      clearAccessToken();
      dispatch(unsetAuthUserActionCreator());
    }
  };
}

export function asyncChangePassword({
  oldPassword,
  newPassword,
}: {
  oldPassword: string;
  newPassword: string;
}) {
  return async (dispatch: (action: unknown) => void) => {
    const t = authToastText[getLang()];
    try {
      const result = await changePassword(oldPassword, newPassword);
      if (result.status === "success") {
        notify.success(t.passwordChanged);
        setTimeout(() => {
          clearAccessToken();
          dispatch(unsetAuthUserActionCreator());
        }, 3000);
      } else {
        if (result.data?.errors && result.data.errors.length > 0) {
          result.data.errors.forEach((error) => {
            notify.error(translateToastText(error));
          });
        } else {
          notify.error(
            translateToastText(result.message || t.passwordChangeFailed)
          );
        }
      }
    } catch (error) {
      console.error("Change password error:", error);
      notify.error(t.passwordChangeFailed);
    }
  };
}