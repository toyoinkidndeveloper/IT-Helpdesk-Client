import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  Variants,
  AnimatePresence,
  animate,
} from "framer-motion";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import artienceLogo from "@/assets/artience.png";
import { FeatureCard } from "./components/FeatureCard";
import { featuresData } from "./constants/features";
import {
  ArrowRight,
  BookOpen,
  ArrowUp,
  Ticket,
  Zap,
  MonitorSmartphone,
  Server,
  Activity,
  ChevronRight,
  Moon,
  Sun,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import Lottie from "lottie-react";
import DatabaseAnim from "@/assets/lottie/Cloud robotics abstract.json";
import ArtienceLogo from "@/assets/artience.png";
import RobotBaruAnim from "@/assets/lottie/Little power robot.json";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Language } from "@/translations";

const TRANSLATIONS = {
  en: {
    title: "Welcome to",
    titleHighlight: "IT Helpdesk System",
    subtitle:
      "A centralized platform to manage IT requests, troubleshoot issues, and provide fast technical support to ensure smooth business operations.",
    getStarted: "Get Started",
    login: "Login",
    support: {
      badge: "TECHNICAL SUPPORT",
      title: "Experiencing technical issues or errors on the application?",
      desc: "Don't worry, our team is always ready to help you ensure the system runs smoothly.",
    },
    button: "Contact IT Support",
    features: [
      {
        title: "Fast Resolution",
        description:
          "Automated routing and priority assignment to ensure critical issues are resolved quickly.",
      },
      {
        title: "Knowledge Base",
        description:
          "Access a comprehensive repository of solutions and guides for quick self-service troubleshooting.",
      },
      {
        title: "Asset Tracking",
        description:
          "Keep track of hardware and software assets, their status, and assignments across the organization.",
      },
      {
        title: "24/7 Support",
        description:
          "Continuous monitoring and support system to minimize downtime and maintain productivity.",
      },
    ],
    footer1: "PT. Toyo Ink Indonesia.",
    footer2: "All rights reserved.",
  },
  id: {
    title: "Selamat Datang di",
    titleHighlight: "Sistem IT Helpdesk",
    subtitle:
      "Platform terpusat untuk mengelola permintaan IT, menangani kendala teknis, dan memberikan dukungan cepat guna memastikan kelancaran operasional bisnis.",
    getStarted: "Mulai Sekarang",
    login: "Masuk",
    features: [
      {
        title: "Manajemen Tiket",
        description:
          "Kirim, pantau, dan kelola semua permintaan IT dengan mudah dalam satu ruang kerja digital yang teratur.",
      },
      {
        title: "Penyelesaian Cepat",
        description:
          "Sistem routing otomatis dan penentuan prioritas untuk memastikan masalah kritis terselesaikan dengan cepat.",
      },
      {
        title: "Basis Pengetahuan",
        description:
          "Akses kumpulan solusi dan panduan komprehensif untuk penyelesaian masalah mandiri secara cepat.",
      },
      {
        title: "Pelacakan Aset",
        description:
          "Pantau aset perangkat keras dan perangkat lunak, status, serta distribusinya di seluruh perusahaan.",
      },
      {
        title: "Dukungan 24/7",
        description:
          "Sistem pemantauan dan dukungan berkelanjutan untuk meminimalkan waktu henti dan menjaga produktivitas.",
      },
    ],
    footer1: "PT. Toyo Ink Indonesia.",
    footer2: "Hak cipta dilindungi undang-undang.",
  },
  ja: {
    title: "ようこそ",
    titleHighlight: "IT ヘルプデスクシステム",
    subtitle:
      "IT リクエストを管理し、問題のトラブルシューティングを行い、スムーズなビジネス運営を確保するための迅速なテクニカルサポートを提供する集中型プラットフォーム。",
    getStarted: "始める",
    login: "ログイン",
    features: [
      {
        title: "チケット管理",
        description:
          "すべてのITリクエストを整理されたデジタルワークスペースで簡単に送信、追跡、管理できます。",
      },
      {
        title: "迅速な解決",
        description:
          "自動ルーティングと優先順位の割り当てにより、重大な問題が迅速に解決されます。",
      },
      {
        title: "ナレッジベース",
        description:
          "迅速なセルフサービストラブルシューティングのための解決策とガイドの包括的なリポジトリにアクセスします。",
      },
      {
        title: "資産追跡",
        description:
          "ハードウェアおよびソフトウェア資産、そのステータス、および組織全体での割り当てを追跡します。",
      },
      {
        title: "24時間年中無休のサポート",
        description:
          "ダウンタイムを最小限に抑え、生産性を維持するための継続的な監視およびサポートシステム。",
      },
    ],
    footer1: "PT. Toyo Ink Indonesia.",
    footer2: "全著作権所有。",
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.1,
    },
  },
};

const letterVariants: Variants = {
  hidden: { opacity: 0, filter: "blur(8px)", y: 5 },
  visible: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const TypewriterText = ({
  text,
  className = "",
  letterClassName = "",
  showCursor = false,
}: {
  text: string;
  className?: string;
  letterClassName?: string;
  showCursor?: boolean;
}) => (
  <span className={className}>
    {text.split(" ").map((word, wordIndex, array) => (
      <span key={wordIndex} className="inline-block">
        {word.split("").map((char, charIndex) => (
          <motion.span
            key={charIndex}
            variants={letterVariants}
            className={`inline-block ${letterClassName}`}
          >
            {char}
          </motion.span>
        ))}
        {wordIndex < array.length - 1 && (
          <span className="inline-block" style={{ minWidth: "0.25em" }}>
            &nbsp;
          </span>
        )}
      </span>
    ))}
    {showCursor && (
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{
          duration: 0.8,
          repeat: Infinity,
          ease: "linear",
          delay: 1.5,
        }}
        className={`inline-block -ml-1 font-light ${letterClassName}`}
      >
        |
      </motion.span>
    )}
  </span>
);

interface FloatingBadgeProps {
  icon: React.ReactNode;
  text: string;
  tooltipText?: string;
  className?: string;
  delay?: number;
  yOffset?: number;
}

const FloatingBadge = ({
  icon,
  text,
  tooltipText,
  className = "",
  delay = 0,
  yOffset = 12,
}: FloatingBadgeProps) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
    animate={{
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      y: [0, -yOffset, 0],
      x: [0, yOffset * 0.3, 0],
      rotate: [0, 2, -1, 0],
    }}
    transition={{
      y: {
        duration: 4 + delay,
        repeat: Infinity,
        ease: "easeInOut",
        delay: delay,
      },
      x: {
        duration: 5 + delay,
        repeat: Infinity,
        ease: "easeInOut",
        delay: delay,
      },
      rotate: {
        duration: 6 + delay,
        repeat: Infinity,
        ease: "easeInOut",
        delay: delay,
      },
      opacity: { duration: 0.8, delay: delay },
      scale: { duration: 0.8, delay: delay, type: "spring", damping: 15 },
      filter: { duration: 0.8, delay: delay },
    }}
    className={`absolute bg-card/70 backdrop-blur-xl border border-primary/20 rounded-2xl p-3 shadow-2xl shadow-primary/10 flex items-center gap-3 z-20 hover:border-primary/50 transition-colors duration-300 group cursor-default ${className}`}
  >
    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-500 shrink-0">
      {icon}
    </div>
    <div className="flex flex-col overflow-hidden">
      <span className="text-xs md:text-sm font-semibold text-foreground tracking-wide whitespace-nowrap">
        {text}
      </span>
      {tooltipText && (
        <span className="text-[10px] text-muted-foreground whitespace-nowrap max-w-0 opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-500 overflow-hidden leading-tight group-hover:mt-1">
          {tooltipText}
        </span>
      )}
    </div>
  </motion.div>
);

const MagneticButton = ({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouse = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!ref.current) return;
    const { clientX, clientY } = e;
    const { width, height, left, top } = ref.current.getBoundingClientRect();
    const x = clientX - (left + width / 2);
    const y = clientY - (top + height / 2);
    setPosition({ x: x * 0.15, y: y * 0.15 });
  };

  const reset = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 150, damping: 15, mass: 0.1 }}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.button>
  );
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [rootElement, setRootElement] = useState<HTMLElement | null>(null);

  const t =
    TRANSLATIONS[language as keyof typeof TRANSLATIONS] || TRANSLATIONS.en;

  useEffect(() => {
    const el = document.getElementById("root");
    if (el) setRootElement(el);
  }, []);

  const rootRef = { current: rootElement as HTMLElement };
  const { scrollYProgress } = useScroll({
    container: rootElement ? rootRef : undefined,
  });

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    if (!rootElement) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = rootElement;
      if (scrollHeight > clientHeight + 100 && scrollTop > 100) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    rootElement.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => rootElement.removeEventListener("scroll", handleScroll);
  }, [rootElement]);

  const scrollToTop = () => {
    if (rootElement) {
      const currentScroll = rootElement.scrollTop;
      animate(currentScroll, 0, {
        type: "spring",
        stiffness: 40,
        damping: 14,
        mass: 1.2,
        onUpdate: (latest) => {
          rootElement.scrollTop = latest;
        },
      });
    }
  };

  const yPos = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    mouseX.set(clientX / innerWidth - 0.5);
    mouseY.set(clientY / innerHeight - 0.5);
  };

  const springConfig = { damping: 30, stiffness: 70, mass: 1.5 };
  const bgX = useSpring(
    useTransform(mouseX, [-0.5, 0.5], [-45, 45]),
    springConfig
  );
  const bgY = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [-45, 45]),
    springConfig
  );
  const heroY = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [-25, 25]),
    springConfig
  );

  return (
    <>
      <div
        onMouseMove={handleMouseMove}
        className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-500 overflow-x-hidden selection:bg-primary/20"
      >
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-40 md:opacity-60">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(to right, color-mix(in srgb, var(--primary) 10%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--primary) 10%, transparent) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
                maskImage:
                  "radial-gradient(ellipse 80% 80% at 50% 50%, #000 20%, transparent 100%)",
              }}
            />
            <motion.div
              animate={{ top: ["-10%", "110%"] }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute left-0 right-0 h-[2px] bg-primary/50 shadow-[0_0_15px_rgba(37,99,235,0.8)]"
            />
          </div>

          <motion.div style={{ y: yPos }} className="absolute inset-0">
            <motion.div style={{ x: bgX, y: bgY }} className="absolute inset-0">
              <motion.div
                animate={{
                  x: ["0vw", "12vw", "-8vw", "0vw"],
                  y: ["0vh", "-8vh", "12vh", "0vh"],
                  scale: [1, 1.25, 0.85, 1],
                  rotate: [0, 90, 270, 360],
                }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
                className="absolute -top-[15%] -right-[10%] w-[75vw] h-[55vw] rounded-full bg-primary/[0.02] blur-[140px]"
              />
              <motion.div
                animate={{
                  x: ["0vw", "-15vw", "10vw", "0vw"],
                  y: ["0vh", "12vh", "-8vh", "0vh"],
                  scale: [1, 0.8, 1.3, 1],
                  rotate: [360, 270, 90, 0],
                }}
                transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
                className="absolute top-[15%] -left-[15%] w-[65vw] h-[65vw] rounded-full bg-secondary/[0.02] blur-[150px]"
              />
            </motion.div>
          </motion.div>
        </div>

        <nav className="relative z-50 container mx-auto px-4 md:px-8 py-5 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => navigate("/")}
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
              <span className="text-primary-foreground font-extrabold text-lg tracking-tighter">
                IT
              </span>
            </div>
            <img
              src={artienceLogo}
              alt="Artience Logo"
              className="hidden lg:block h-5 w-auto object-contain filter-none"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-4"
          >
            <div className="flex items-center gap-2">
              <Select
                value={language}
                onValueChange={(v) => setLanguage(v as Language)}
              >
                <SelectTrigger className="w-[110px] h-9 text-xs font-semibold bg-transparent border-primary/20 hover:bg-muted/50 transition-colors">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent className="shadow-xl z-[100]">
                  <SelectItem value="en" className="cursor-pointer">
                    English
                  </SelectItem>
                  <SelectItem value="id" className="cursor-pointer">
                    Indonesia
                  </SelectItem>
                  <SelectItem value="ja" className="cursor-pointer">
                    日本語
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl border-primary/20 bg-background/50 text-foreground hover:bg-accent hover:text-accent-foreground backdrop-blur-md cursor-pointer"
              aria-label="Toggle Theme"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4 text-slate-700" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" />
              )}
            </Button>

            <Button
              onClick={() => navigate("/login")}
              variant="outline"
              className="rounded-full px-6 h-9 text-sm font-semibold border-primary/30 hover:bg-primary hover:text-primary-foreground transition-all duration-300 cursor-pointer"
            >
              {t.login}
            </Button>
          </motion.div>
        </nav>

        <main className="flex-1 relative z-10 container mx-auto px-4 pt-10 pb-32">
          <div className="relative flex flex-col items-center justify-center min-h-[580px]">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="hidden lg:flex absolute left-0 top-0 flex-col gap-3 w-64 p-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-primary/15 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-primary/10 pb-2">
                <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                  <Activity className="w-3.5 h-3.5 text-primary" />
                  Live dashboard
                </span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>{" "}
                    Ticket states
                  </span>
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5">
                    Open <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>{" "}
                    Ticket saved
                  </span>
                  <span className="bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5">
                    Pending <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>{" "}
                    Ticket correct
                  </span>
                  <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5">
                    High <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="hidden lg:block absolute left-4 bottom-4 w-52 h-52 pointer-events-none"
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-primary/30 animate-[spin_20s_linear_infinite]" />
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary/20 to-primary/5 flex items-center justify-center backdrop-blur-md border border-primary/20 shadow-inner">
                  <Zap className="w-12 h-12 text-primary animate-pulse" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="hidden lg:flex absolute right-4 top-2 p-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-primary/15 shadow-xl items-center gap-3"
            >
              <div className="p-3 rounded-xl bg-primary/10 text-primary">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-foreground">
                  Knowledge Base
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Self-service guides & docs
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="hidden lg:flex absolute right-0 bottom-0 items-center gap-4"
            >
              <div className="p-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-primary/15 shadow-xl flex items-center gap-3">
                <Server className="w-8 h-8 text-primary" />
                <div>
                  <div className="text-xs font-bold text-foreground">
                    Server Status
                  </div>
                  <div className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />{" "}
                    99.9% Uptime
                  </div>
                </div>
              </div>
            </motion.div>

            <div className="z-20 w-full max-w-3xl text-center flex flex-col items-center my-auto">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="mb-8 px-5 py-2 inline-flex items-center gap-2 rounded-full border-2 border-blue-500 bg-blue-500/5 text-blue-500 font-bold text-xs tracking-wide shadow-md shadow-blue-500/10 dark:border-amber-500 dark:bg-amber-500/5 dark:text-amber-500 dark:shadow-amber-500/10 transition-all cursor-default animate-[pulse_3s_infinite]"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75 dark:bg-amber-400"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500 dark:bg-amber-500"></span>
                </span>
                Next-Gen IT Support
              </motion.div>

              <motion.div
                key={language}
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter text-foreground mb-6 leading-[1.1]">
                  <TypewriterText text={t.title} />
                  <br className="hidden md:block" />
                  <span className="relative inline-block mt-2">
                    <style>{`
                      .shimmer-text {
                        background-image: linear-gradient(to right, var(--primary), #3b82f6, var(--primary));
                        background-size: 200% auto;
                        animation: shimmer 4s linear infinite;
                      }
                      @keyframes shimmer {
                        0% { background-position: 0% 50%; }
                        100% { background-position: 200% 50%; }
                      }
                    `}</style>
                    <TypewriterText
                      text={t.titleHighlight}
                      letterClassName="text-transparent bg-clip-text shimmer-text drop-shadow-xl"
                      showCursor={true}
                    />
                  </span>
                </h1>
              </motion.div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={language}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={{
                    hidden: { opacity: 0, y: 10, filter: "blur(4px)" },
                    visible: {
                      opacity: 1,
                      y: 0,
                      filter: "blur(0px)",
                      transition: {
                        staggerChildren: 0.02,
                        delayChildren: 0.1,
                        duration: 0.5,
                      },
                    },
                    exit: {
                      opacity: 0,
                      y: -10,
                      filter: "blur(8px)",
                      transition: { duration: 0.3, ease: "easeInOut" },
                    },
                  }}
                  className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed"
                >
                  {t.subtitle}
                </motion.p>
              </AnimatePresence>

              <div className="relative p-8 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-primary/20 bg-primary/5 backdrop-blur-md pointer-events-none -z-10 scale-125 border-dashed" />
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.4,
                    type: "spring",
                    stiffness: 120,
                  }}
                  className="flex justify-center"
                >
                  <MagneticButton
                    onClick={() => navigate("/login")}
                    className="group/btn rounded-full h-14 px-10 text-lg font-bold flex items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
                  >
                    {t.getStarted}
                    <motion.span className="inline-block transition-transform duration-300 group-hover/btn:translate-x-2">
                      <ArrowRight className="w-5 h-5" />
                    </motion.span>
                  </MagneticButton>
                </motion.div>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 1,
              delay: 0.3,
              type: "spring",
              stiffness: 70,
            }}
            style={{ y: heroY }}
            className="w-full max-w-2xl mx-auto relative z-10 mt-12 flex flex-col items-center"
          >
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.5, 0.3],
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-0 bg-primary/20 rounded-full blur-[100px] -z-10"
            />
            <FloatingBadge
              icon={<Zap className="w-5 h-5" />}
              text="Fast Support"
              className="top-6 left-0 md:left-4"
              delay={0}
            />
            <FloatingBadge
              icon={<Ticket className="w-5 h-5" />}
              text="Quick Ticket"
              className="top-1/3 right-0 md:right-4"
              delay={0.8}
            />
            <FloatingBadge
              icon={<MonitorSmartphone className="w-5 h-5" />}
              text="Asset Tracking"
              className="bottom-20 left-4 md:left-8"
              delay={1.5}
            />

            <div className="relative w-full max-w-md">
              <Lottie
                animationData={DatabaseAnim}
                className="w-full h-auto mix-blend-multiply dark:mix-blend-normal opacity-90 relative z-10"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="w-full max-w-xl mt-6 py-4 px-8 rounded-2xl bg-card/40 backdrop-blur-2xl border border-primary/20 shadow-2xl flex items-center justify-center relative z-20"
            >
              <h3 className="text-lg md:text-xl font-black tracking-widest text-foreground/80 dark:text-blue-400 uppercase">
                TOYO INK INDONESIA
              </h3>
            </motion.div>
          </motion.div>

          <div className="mt-32 relative z-20">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">
                Everything you need.
              </h2>
              <p className="text-lg text-muted-foreground">
                Powerful tools designed for modern IT teams.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-100px" }}
              className="grid grid-cols-1 md:grid-cols-6 gap-6 max-w-6xl mx-auto px-4 mt-12 auto-rows-fr"
            >
              {featuresData.map((feature, index) => {
                const isBottomRow = index === 3 || index === 4;
                return (
                  <div
                    key={`feature-wrapper-${index}`}
                    className={`w-full ${
                      isBottomRow ? "md:col-span-3" : "md:col-span-2"
                    }`}
                  >
                    <FeatureCard feature={feature} index={index} />
                  </div>
                );
              })}
            </motion.div>
          </div>
        </main>

        <div className="relative max-w-6xl mx-auto px-4 w-full z-20 mt-10">
          <div className="absolute -top-16 -left-4 sm:-left-6 sm:-top-16 w-36 h-36 sm:w-40 sm:h-40 z-10 filter drop-shadow-md hover:scale-110 transition-transform duration-300 dark:invert dark:brightness-150 flex items-center justify-center">
            <Lottie
              animationData={RobotBaruAnim}
              loop={true}
              className="w-full h-full"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            whileHover={{
              y: -5,
              boxShadow: "0 20px 40px -15px rgba(59, 130, 246, 0.15)",
            }}
            className="relative pl-24 pr-6 pt-6 pb-6 rounded-2xl bg-card/50 backdrop-blur-xl border border-border/40 text-left shadow-md overflow-visible flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <motion.h4
                  animate={{
                    y: [0, -6, 0],
                    backgroundPosition: ["0% 50%", "200% 50%"],
                  }}
                  transition={{
                    y: { duration: 3, ease: "easeInOut", repeat: Infinity },
                    backgroundPosition: {
                      duration: 3,
                      ease: "linear",
                      repeat: Infinity,
                    },
                  }}
                  className="text-base font-black tracking-wide uppercase inline-block"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg, #3b82f6 0%, #60a5fa 25%, #93c5fd 50%, #3b82f6 100%)",
                    backgroundSize: "200% auto",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {language === "ja"
                    ? "テクニカルサポート"
                    : "TECHNICAL SUPPORT"}
                </motion.h4>
                <div className="flex-1" />
              </div>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-xs text-muted-foreground leading-relaxed text-left mb-1"
              >
                <span className="font-bold text-slate-800 dark:text-white block">
                  {language === "ja"
                    ? "アプリケーションで技術的な問題やエラーが発生していませんか?"
                    : language === "en"
                    ? "Experiencing technical issues or errors on the application?"
                    : "Mengalami kendala teknis atau error pada aplikasi?"}
                </span>
                {language === "ja"
                  ? "ご安心ください。システムがスムーズに動作するよう、当社のチームがいつでもサポートいたします。"
                  : language === "en"
                  ? "Don't worry, our team is always ready to help you ensure the system runs smoothly."
                  : "Jangan khawatir, tim kami selalu siap membantu Anda untuk memastikan sistem berjalan dengan lancar."}
              </motion.p>
            </div>

            <div className="flex-shrink-0 pt-2 sm:pt-0 relative z-10">
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=it@toyoink.co.id&su=Technical%20Support%20Helpdesk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-all cursor-pointer shadow-md"
              >
                {language === "ja"
                  ? "ITサポートに連絡"
                  : language === "en"
                  ? "Contact IT Support"
                  : "Hubungi IT Support"}
              </a>
            </div>
          </motion.div>
        </div>

        <footer className="mt-20 border-t border-border/40 bg-card/60 backdrop-blur-md py-6 text-center text-muted-foreground relative z-20">
          <div className="flex justify-center items-center mb-4">
            <div
              className="mx-auto block relative select-none pointer-events-none"
              style={{
                background: "transparent",
                backgroundColor: "transparent",
                border: "none",
              }}
            >
              <svg className="absolute w-0 h-0">
                <filter
                  id="neon-glow-artience"
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="3"
                    floodColor="#ffffff"
                    floodOpacity="0.9"
                  />
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="8"
                    floodColor="#ffffff"
                    floodOpacity="0.7"
                  />
                </filter>
              </svg>
              <img
                src={ArtienceLogo}
                alt="Artience Logo"
                style={{
                  background: "transparent",
                  backgroundColor: "transparent",
                  border: "none",
                  boxShadow: "none",
                  padding: "0",
                }}
                className="h-7 w-auto object-contain mx-auto block filter-none transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              {language === "ja"
                ? "著作権 © 2026 PT. Toyo Ink Indonesia."
                : language === "id"
                ? "Hak Cipta 2026 PT. Toyo Ink Indonesia."
                : "Copyright © 2026 PT. Toyo Ink Indonesia."}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-400">
              {language === "ja"
                ? "無断転載を禁じます。"
                : language === "id"
                ? "Hak cipta dilindungi undang-undang."
                : "All rights reserved."}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400/90 dark:text-slate-500">
              Project by Lukman Pirmansyah (IT)
            </p>
          </div>
        </footer>
      </div>

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.3, y: 50, filter: "blur(8px)" }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              filter: "blur(0px)",
              transition: {
                type: "spring",
                stiffness: 100,
                damping: 15,
                mass: 1,
              },
            }}
            exit={{
              opacity: 0,
              scale: 0.3,
              y: 50,
              filter: "blur(8px)",
              transition: {
                duration: 0.35,
                ease: "easeInOut",
              },
            }}
            whileHover={{
              scale: 1.15,
              y: -8,
              transition: { type: "spring", stiffness: 300, damping: 15 },
            }}
            whileTap={{ scale: 0.92 }}
            onClick={scrollToTop}
            className="fixed z-[100] w-12 h-12 md:w-14 md:h-14 rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/40 flex items-center justify-center transition-colors cursor-pointer"
            style={{
              position: "fixed",
              bottom: "clamp(120px, 15vh, 160px)",
              right: "clamp(1.5rem, 5vw, 2.5rem)",
              left: "auto",
            }}
          >
            <ArrowUp className="w-5 h-5 md:w-6 md:h-6" />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}