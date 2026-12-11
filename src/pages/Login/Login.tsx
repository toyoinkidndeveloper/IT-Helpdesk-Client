import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion } from "framer-motion";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import type { RootState } from "@/store";
import { asyncSetAuthUser } from "@/store/authUser/action";
import { useLanguage } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";
import Lottie from "lottie-react";
import robotHelloAnimation from "@/assets/lottie/Cute Bot Say Users Hello.json";
import heloitLogo from "@/assets/heloit-logo.png";

const loginTranslations = {
  en: {
    subtitle: "Enter your credentials to login",
    username: "Username",
    usernamePlaceholder: "Enter your username",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    loginButton: "Login",
    loggingIn: "Verifying...",
    errorEmpty: "Please enter your username and password.",
    successMsg: "Welcome back!",
  },
  id: {
    subtitle: "Masukkan kredensial Anda untuk masuk",
    username: "Nama Pengguna",
    usernamePlaceholder: "Masukkan nama pengguna Anda",
    password: "Kata Sandi",
    passwordPlaceholder: "Masukkan kata sandi Anda",
    loginButton: "Masuk",
    loggingIn: "Memverifikasi...",
    errorEmpty: "Silakan isi nama pengguna dan kata sandi Anda.",
    successMsg: "Selamat datang kembali!",
  },
  ja: {
    subtitle: "ログインするには資格情報を入力してください",
    username: "ユーザー名",
    usernamePlaceholder: "ユーザー名を入力してください",
    password: "パスワード",
    passwordPlaceholder: "パスワードを入力してください",
    loginButton: "ログイン",
    loggingIn: "検証中...",
    errorEmpty: "ユーザー名とパスワードを入力してください。",
    successMsg: "おかえりなさい!",
  },
};

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const activeLang = typeof language === "string" ? language : "en";
  const currentLangPack =
    loginTranslations[activeLang as "en" | "id" | "ja"] || loginTranslations.en;

  const reduxError = useAppSelector((state: RootState) => state.authUser?.error);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isShowPassword, setIsShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("dms-qa-theme") || "light";
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    dispatch({ type: "CLEAR_AUTH_ERROR" });
  }, [dispatch]);

  useEffect(() => {
    if (reduxError) {
      const errorMessage =
        typeof reduxError === "object" && reduxError !== null
          ? (reduxError as any).message || JSON.stringify(reduxError)
          : String(reduxError);
      setLocalError(errorMessage);
      setIsLoggingIn(false);
    }
  }, [reduxError]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    dispatch({ type: "CLEAR_AUTH_ERROR" });

    if (!username.trim() || !password.trim()) {
      notify.error(currentLangPack.errorEmpty);
      setLocalError(currentLangPack.errorEmpty);
      return;
    }

    setIsLoggingIn(true);

    try {
      const result: any = await dispatch(
        asyncSetAuthUser({
          username: username.trim(),
          password: password.trim(),
        })
      );

      if (result?.success && result?.user) {
        const currentTheme = localStorage.getItem("dms-qa-theme") || "light";
        document.documentElement.classList.toggle("dark", currentTheme === "dark");

        // Deteksi role user agar diarahkan ke halaman yang sesuai
        const user = result.user;
        let rawRole = "";
        if (typeof user.role === "string") {
          rawRole = user.role;
        } else if (typeof user.role === "object" && user.role !== null) {
          rawRole =
            user.role.name ||
            user.role.roleName ||
            user.role.code ||
            user.role.slug ||
            "";
        } else if (typeof user.roleName === "string") {
          rawRole = user.roleName;
        } else if (Array.isArray(user.roles) && user.roles.length > 0) {
          const firstRole = user.roles[0];
          rawRole =
            typeof firstRole === "string"
              ? firstRole
              : firstRole?.name || firstRole?.role?.name || "";
        }

        const normalizedRole = rawRole.toLowerCase().replace(/[\s_-]/g, "");

        if (["superadmin", "superadministrator"].includes(normalizedRole)) {
          navigate("/role-selection", { replace: true });
        } else if (
          ["admin", "systemadmin", "administrator", "itadmin"].includes(
            normalizedRole
          )
        ) {
          navigate("/dashboard", { replace: true });
        } else {
          navigate("/portal", { replace: true });
        }
      } else {
        setIsLoggingIn(false);
      }
    } catch (err: any) {
      console.error(err);
      const msg =
        err && typeof err === "object"
          ? err.message || "Authentication failed"
          : String(err);
      setLocalError(msg);
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 transition-colors duration-300 select-none overflow-hidden">
      {/* BACKGROUND GRID PATTERN, REACTIVE TYPING & DECORATIONS */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* 1. Base Grid & Ambient Glow */}
        <div className="absolute inset-0 opacity-40 dark:opacity-20">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
              backgroundSize: "45px 45px",
            }}
          />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl" />
        </div>

        {/* 3. Floating Tech Texts & Data Beams */}
        <div className="absolute inset-0 opacity-60">
          {/* Floating Texts */}
          <motion.div
            animate={{ y: [0, -20, 0], opacity: [0, 0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[10%] left-[20%] text-xs font-mono text-blue-500 font-bold"
          >
            0101
          </motion.div>
          <motion.div
            animate={{ y: [0, 20, 0], opacity: [0, 0.7, 0] }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              delay: 0.3,
              ease: "easeInOut",
            }}
            className="absolute top-[30%] right-[15%] text-xs font-mono text-blue-500 font-bold"
          >
            IT-SYS
          </motion.div>
          <motion.div
            animate={{ y: [0, 30, 0], opacity: [0, 0.5, 0] }}
            transition={{
              duration: 3,
              repeat: Infinity,
              delay: 0.7,
              ease: "easeInOut",
            }}
            className="absolute bottom-[40%] left-[10%] text-xs font-mono text-blue-500 font-bold"
          >
            &lt;/&gt;
          </motion.div>

          {/* Data Beams */}
          <motion.div
            animate={{ x: ["-100vw", "100vw"], opacity: [0, 1, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
            className="absolute top-[15%] left-0 w-48 h-[1px] bg-gradient-to-r from-transparent via-blue-500 to-transparent"
          />
          <motion.div
            animate={{ x: ["100vw", "-100vw"], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: 0.5,
              ease: "linear",
            }}
            className="absolute top-[25%] left-0 w-64 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-transparent"
          />
          <motion.div
            animate={{ x: ["-100vw", "100vw"], opacity: [0, 1, 0] }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: 0.2,
              ease: "linear",
            }}
            className="absolute top-[45%] left-0 w-32 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"
          />
          <motion.div
            animate={{ x: ["100vw", "-100vw"], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              delay: 0.7,
              ease: "linear",
            }}
            className="absolute bottom-[35%] left-0 w-56 h-[2px] bg-gradient-to-r from-transparent via-blue-400 to-transparent"
          />
          <motion.div
            animate={{ x: ["-100vw", "100vw"], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: 0.1,
              ease: "linear",
            }}
            className="absolute bottom-[20%] left-0 w-40 h-[1px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
          />
          <motion.div
            animate={{ x: ["100vw", "-100vw"], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              delay: 0.8,
              ease: "linear",
            }}
            className="absolute bottom-[10%] left-0 w-72 h-[1px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent"
          />
        </div>
      </div>

      {/* TWO COLUMNS WRAPPER */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center justify-center">
        {/* LEFT COLUMN: LOGIN CARD */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full flex justify-center lg:justify-end"
        >
          <Card className="w-full max-w-md border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl rounded-[32px] p-6 sm:p-10">
          <CardHeader className="space-y-2 pb-6 p-0 flex flex-col items-center text-center">
  <div className="mx-auto w-16 h-16 rounded-2xl overflow-hidden bg-[#141b66] flex items-center justify-center shadow-lg shadow-blue-900/25 ring-2 ring-blue-500/20 mb-2">
    <img
      src={heloitLogo}
      alt="HeloIT Logo"
      className="h-full w-full object-cover scale-[1.62]"
    />
  </div>
  <CardTitle className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
    IT Helpdesk
  </CardTitle>
  <CardDescription className="text-sm text-slate-400 dark:text-slate-500 font-medium">
    {currentLangPack.subtitle}
  </CardDescription>
</CardHeader>

            <CardContent className="p-0">
              {localError && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4"
                >
                  <Alert
                    variant="destructive"
                    className="rounded-2xl p-3 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40"
                  >
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                    <AlertDescription className="font-bold text-xs text-left text-red-600 dark:text-red-400">
                      {localError}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-1.5 text-left">
                  <Label
                    htmlFor="username"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 pl-0.5"
                  >
                    {currentLangPack.username}
                  </Label>
                  <Input
                    id="username"
                    placeholder={currentLangPack.usernamePlaceholder}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    disabled={isLoggingIn}
                    autoComplete="username"
                    className="h-11 rounded-2xl bg-slate-50/50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-medium focus-visible:ring-blue-500"
                  />
                </div>

                <div className="grid gap-1.5 text-left">
                  <Label
                    htmlFor="password"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 pl-0.5"
                  >
                    {currentLangPack.password}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={isShowPassword ? "text" : "password"}
                      placeholder={currentLangPack.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoggingIn}
                      autoComplete="current-password"
                      className="h-11 rounded-2xl bg-slate-50/50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-medium pr-10 focus-visible:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setIsShowPassword(!isShowPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    >
                      {isShowPassword ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl text-sm flex items-center justify-center cursor-pointer transition-all shadow-lg shadow-blue-500/10 active:scale-[0.99]"
                    disabled={isLoggingIn}
                  >
                    {isLoggingIn ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {currentLangPack.loggingIn}
                      </span>
                    ) : (
                      currentLangPack.loginButton
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>

        {/* KOLOM KANAN: MASKOT ROBOT LUCI */}
        <motion.div
          initial={{ opacity: 0, x: 30, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="w-full hidden lg:flex flex-col items-center justify-center relative min-h-[400px]"
        >
          <div className="w-full max-w-lg lg:max-w-xl xl:max-w-2xl flex justify-center items-center relative z-10">
            <Lottie
              animationData={robotHelloAnimation}
              loop={true}
              className="w-full h-auto object-contain drop-shadow-xl"
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
}