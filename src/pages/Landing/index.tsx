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
  ExternalLink,
} from "lucide-react";
import { useEffect, useState, useRef, memo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import Lottie from "lottie-react";
import ArtienceLogo from "@/assets/artience.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Language } from "@/translations";
import heloitLogo from "@/assets/heloit-logo.png";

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
    whatsappMenuTitle: "Chat via WhatsApp",
    whatsappContacts: [
      {
        name: "Mr. Pungki Wibowo",
        division: "IT Infrastructure",
        phone: "+62 877-8833-2767",
        href: "https://wa.me/6287788332767?text=Hello%20Mr.%20Pungki%20Wibowo%2C%20I%20need%20technical%20support%20regarding%20IT%20Infrastructure.",
      },
      {
        name: "Mr. Lukman Pirmansah",
        division: "Software Development",
        phone: "+62 896-6022-3290",
        href: "https://wa.me/6289660223290?text=Hello%20Mr.%20Lukman%20Pirmansyah%2C%20I%20need%20technical%20support%20regarding%20Software%20Development.",
      },
    ],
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
    whatsappMenuTitle: "Hubungi via WhatsApp",
    whatsappContacts: [
      {
        name: "Pak Pungki Wibowo",
        division: "IT Infrastructure",
        phone: "+62 877-8833-2767",
        href: "https://wa.me/6287788332767?text=Halo%20Pak%20Pungki%20Wibowo%2C%20saya%20membutuhkan%20bantuan%20teknis%20terkait%20IT%20Infrastructure.",
      },
      {
        name: "Pak Lukman Pirmansah",
        division: "Software Development",
        phone: "+62 896-6022-3290",
        href: "https://wa.me/6289660223290?text=Halo%20Pak%20Lukman%20Pirmansyah%2C%20saya%20membutuhkan%20bantuan%20teknis%20terkait%20Software%20Development.",
      },
    ],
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
    whatsappMenuTitle: "WhatsAppでお問い合わせ",
    whatsappContacts: [
      {
        name: "Pungki Wibowo 氏",
        division: "IT Infrastructure",
        phone: "+62 877-8833-2767",
        href: "https://wa.me/6287788332767?text=Pungki%20Wibowo%20%E6%B0%8F%E3%80%81IT%20Infrastructure%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%94%E7%9B%B8%E8%AB%87%E3%81%8C%E3%81%82%E3%82%8A%E3%81%BE%E3%81%99%E3%80%82",
      },
      {
        name: "Lukman Pirmansah 氏",
        division: "Software Development",
        phone: "+62 896-6022-3290",
        href: "https://wa.me/6289660223290?text=Lukman%20Pirmansyah%20%E6%B0%8F%E3%80%81Software%20Development%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%94%E7%9B%B8%E8%AB%87%E3%81%8C%E3%81%82%E3%82%8A%E3%81%BE%E3%81%99%E3%80%82",
      },
    ],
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

const WhatsAppLogo = memo(({ className = "w-11 h-11" }: { className?: string }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.458 1.71 6.398L3.2 28.8l6.584-1.682a12.74 12.74 0 0 0 6.22 1.616h.006c7.058 0 12.794-5.74 12.794-12.8 0-3.42-1.332-6.636-3.75-9.054A12.716 12.716 0 0 0 16.004 3.2Z"
      fill="#25D366"
    />
    <path
      d="M16.004 5.4c-5.846 0-10.6 4.754-10.6 10.6 0 1.988.554 3.924 1.602 5.602l.25.4-1.014 3.704 3.8-.996.386.23a10.556 10.556 0 0 0 5.576 1.58h.004c5.844 0 10.596-4.754 10.596-10.6 0-2.832-1.102-5.494-3.104-7.496A10.532 10.532 0 0 0 16.004 5.4Z"
      fill="#25D366"
    />
    <path
      d="M12.24 10.35c-.28-.62-.57-.63-.84-.64h-.72c-.25 0-.65.09-.99.47-.34.37-1.3 1.27-1.3 3.1 0 1.83 1.33 3.6 1.52 3.85.18.25 2.57 4.11 6.34 5.6 3.14 1.24 3.78.99 4.46.93.68-.06 2.2-.9 2.51-1.77.31-.87.31-1.61.22-1.77-.09-.15-.34-.25-.72-.43-.37-.19-2.2-1.08-2.54-1.21-.34-.12-.59-.19-.84.19-.25.37-.96 1.21-1.18 1.45-.22.25-.43.28-.81.09-.37-.18-1.57-.58-3-1.85-1.11-.99-1.86-2.21-2.08-2.58-.22-.37-.02-.57.16-.76.17-.17.37-.43.56-.65.19-.22.25-.37.37-.62.13-.25.06-.47-.03-.65-.09-.19-.82-2.02-1.15-2.76Z"
      fill="#FFFFFF"
    />
  </svg>
));

const GmailLogo = memo(({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    viewBox="10 12.5 28 24.5"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="gmailLeft" x1="11" y1="14" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF6B9D" />
        <stop offset="100%" stopColor="#FF4B3E" />
      </linearGradient>
      <linearGradient id="gmailRight" x1="24" y1="24" x2="37" y2="14" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF4B3E" />
        <stop offset="55%" stopColor="#FF8A00" />
        <stop offset="100%" stopColor="#FFD426" />
      </linearGradient>
      <linearGradient id="gmailPillarRight" x1="34" y1="18" x2="34" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#60A5FA" />
      </linearGradient>
    </defs>
    <path
      d="M11 18V33.5C11 34.88 12.12 36 13.5 36H17V22.5L11 18Z"
      fill="#FF4B3E"
    />
    <path
      d="M37 18V33.5C37 34.88 35.88 36 34.5 36H31V22.5L37 18Z"
      fill="url(#gmailPillarRight)"
    />
    <path
      d="M11 16.6C11 14.35 13.55 13.05 15.35 14.4L24 20.9V27.4L11 17.65V16.6Z"
      fill="url(#gmailLeft)"
    />
    <path
      d="M37 16.6C37 14.35 34.45 13.05 32.65 14.4L24 20.9V27.4L37 17.65V16.6Z"
      fill="url(#gmailRight)"
    />
  </svg>
));

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.05,
    },
  },
};

const wordVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

const TypewriterText = memo(
  ({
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
        <motion.span
          key={wordIndex}
          variants={wordVariants}
          className={`inline-block ${letterClassName}`}
        >
          {word}
          {wordIndex < array.length - 1 ? "\u00A0" : ""}
        </motion.span>
      ))}
      {showCursor && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            ease: "linear",
            delay: 0.8,
          }}
          className={`inline-block ml-0.5 font-light ${letterClassName}`}
        >
          |
        </motion.span>
      )}
    </span>
  )
);

interface FloatingBadgeProps {
  icon: React.ReactNode;
  text: string;
  tooltipText?: string;
  className?: string;
  delay?: number;
  yOffset?: number;
}

const FloatingBadge = memo(
  ({
    icon,
    text,
    tooltipText,
    className = "",
    delay = 0,
    yOffset = 10,
  }: FloatingBadgeProps) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -yOffset, 0],
      }}
      transition={{
        y: {
          duration: 4.5 + delay,
          repeat: Infinity,
          ease: "easeInOut",
          delay,
        },
        opacity: { duration: 0.5, delay },
        scale: { duration: 0.5, delay },
      }}
      className={`absolute bg-card/85 backdrop-blur-md border border-primary/20 rounded-2xl p-3 shadow-lg shadow-primary/10 flex items-center gap-3 z-20 hover:border-primary/50 transition-colors duration-300 group cursor-default will-change-transform ${className}`}
    >
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary/20 transition-transform duration-300 shrink-0">
        {icon}
      </div>
      <div className="flex flex-col overflow-hidden">
        <span className="text-xs md:text-sm font-semibold text-foreground tracking-wide whitespace-nowrap">
          {text}
        </span>
        {tooltipText && (
          <span className="text-[10px] text-muted-foreground whitespace-nowrap max-w-0 opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-300 overflow-hidden leading-tight group-hover:mt-1">
            {tooltipText}
          </span>
        )}
      </div>
    </motion.div>
  )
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
    setPosition({ x: x * 0.14, y: y * 0.14 });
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
      transition={{ type: "spring", stiffness: 180, damping: 18, mass: 0.1 }}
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
  const rootRef = useRef<HTMLElement | null>(null);
  const [waMenuOpen, setWaMenuOpen] = useState(false);

  const [databaseAnimData, setDatabaseAnimData] = useState<any>(null);
  const [robotAnimData, setRobotAnimData] = useState<any>(null);

  const databaseSectionRef = useRef<HTMLDivElement>(null);
  const supportSectionRef = useRef<HTMLDivElement>(null);
  const databaseLottieRef = useRef<any>(null);
  const robotLottieRef = useRef<any>(null);
  const isFinePointerRef = useRef(true);

  const t =
    TRANSLATIONS[language as keyof typeof TRANSLATIONS] || TRANSLATIONS.en;

  useEffect(() => {
    const el = document.getElementById("root");
    if (el) {
      rootRef.current = el;
      setRootElement(el);
    }
    if (typeof window !== "undefined" && window.matchMedia) {
      isFinePointerRef.current = window.matchMedia("(pointer: fine)").matches;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      import("@/assets/lottie/Cloud robotics abstract.json")
        .then((mod) => {
          if (active) setDatabaseAnimData(mod.default || mod);
        })
        .catch(() => {});
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const target = supportSectionRef.current;
    if (!target || robotAnimData) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          import("@/assets/lottie/Little power robot.json")
            .then((mod) => {
              setRobotAnimData(mod.default || mod);
            })
            .catch(() => {});
          observer.disconnect();
        }
      },
      { rootMargin: "350px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [robotAnimData]);

  useEffect(() => {
    const dbEl = databaseSectionRef.current;
    const supEl = supportSectionRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === dbEl && databaseLottieRef.current) {
            if (entry.isIntersecting) {
              databaseLottieRef.current.play?.();
            } else {
              databaseLottieRef.current.pause?.();
            }
          }
          if (entry.target === supEl && robotLottieRef.current) {
            if (entry.isIntersecting) {
              robotLottieRef.current.play?.();
            } else {
              robotLottieRef.current.pause?.();
            }
          }
        }
      },
      { threshold: 0.05 }
    );

    if (dbEl) observer.observe(dbEl);
    if (supEl) observer.observe(supEl);
    return () => observer.disconnect();
  }, [databaseAnimData, robotAnimData]);

  const { scrollYProgress } = useScroll({
    container: rootElement ? (rootRef as React.RefObject<HTMLElement>) : undefined,
  });

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    if (!rootElement) return;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const { scrollTop, scrollHeight, clientHeight } = rootElement;
        const shouldShow = scrollHeight > clientHeight + 100 && scrollTop > 100;
        setShowScrollTop((prev) => (prev !== shouldShow ? shouldShow : prev));
        ticking = false;
      });
    };

    rootElement.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => rootElement.removeEventListener("scroll", handleScroll);
  }, [rootElement]);

  const scrollToTop = () => {
    if (rootElement) {
      const currentScroll = rootElement.scrollTop;
      animate(currentScroll, 0, {
        type: "spring",
        stiffness: 45,
        damping: 15,
        mass: 1,
        onUpdate: (latest) => {
          rootElement.scrollTop = latest;
        },
      });
    }
  };

  const yPos = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isFinePointerRef.current) return;
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    mouseX.set(clientX / innerWidth - 0.5);
    mouseY.set(clientY / innerHeight - 0.5);
  };

  const springConfig = { damping: 35, stiffness: 65, mass: 1.2 };
  const bgX = useSpring(
    useTransform(mouseX, [-0.5, 0.5], [-30, 30]),
    springConfig
  );
  const bgY = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [-30, 30]),
    springConfig
  );
  const heroY = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [-18, 18]),
    springConfig
  );

  return (
    <>
      <div
        onMouseMove={handleMouseMove}
        className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300 overflow-x-hidden selection:bg-primary/20"
      >
        {/* Background Grid & Lightweight Radial Glows */}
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
              animate={{ y: ["-10vh", "110vh"] }}
              transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
              className="absolute top-0 left-0 right-0 h-[2px] bg-primary/40 will-change-transform"
            />
          </div>

          <motion.div style={{ y: yPos }} className="absolute inset-0">
            <motion.div
              style={{ x: bgX, y: bgY }}
              className="absolute inset-0 will-change-transform"
            >
              <div
                className="absolute -top-[15%] -right-[10%] w-[65vw] h-[50vw] rounded-full opacity-50"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in srgb, var(--primary) 10%, transparent) 0%, transparent 70%)",
                }}
              />
              <div
                className="absolute top-[15%] -left-[15%] w-[60vw] h-[60vw] rounded-full opacity-45"
                style={{
                  background:
                    "radial-gradient(circle, color-mix(in srgb, var(--primary) 8%, transparent) 0%, transparent 70%)",
                }}
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Navbar */}
        <nav className="relative z-50 container mx-auto px-4 md:px-8 py-5 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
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
              decoding="async"
              className="hidden lg:block h-5 w-auto object-contain filter-none"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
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
              aria-label="Toggle Theme"
              className="w-9 h-9 rounded-xl border-primary/20 bg-background/70 text-foreground hover:bg-accent hover:text-accent-foreground backdrop-blur-sm cursor-pointer"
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

        {/* Main Hero & Features */}
        <main className="flex-1 relative z-10 container mx-auto px-4 pt-10 pb-32">
          <div className="relative flex flex-col items-center justify-center min-h-[560px]">
            {/* Left Top Floating Widget */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="hidden lg:flex absolute left-0 top-0 flex-col gap-3 w-64 p-4 rounded-2xl bg-card/80 backdrop-blur-md border border-primary/15 shadow-lg"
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

            {/* Left Bottom Orbit */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="hidden lg:block absolute left-4 bottom-4 w-52 h-52 pointer-events-none"
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-primary/30 animate-[spin_20s_linear_infinite]" />
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20 shadow-inner">
                  <Zap className="w-12 h-12 text-primary" />
                </div>
              </div>
            </motion.div>

            {/* Right Top Floating Card */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="hidden lg:flex absolute right-4 top-2 p-4 rounded-2xl bg-card/80 backdrop-blur-md border border-primary/15 shadow-lg items-center gap-3"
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

            {/* Right Bottom Floating Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="hidden lg:flex absolute right-0 bottom-0 items-center gap-4"
            >
              <div className="p-4 rounded-2xl bg-card/80 backdrop-blur-md border border-primary/15 shadow-lg flex items-center gap-3">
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

            {/* Center Hero Title & CTA */}
            <div className="z-20 w-full max-w-3xl text-center flex flex-col items-center my-auto">
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-8 px-5 py-2 inline-flex items-center gap-2 rounded-full border-2 border-blue-500 bg-blue-500/5 text-blue-500 font-bold text-xs tracking-wide shadow-sm shadow-blue-500/10 dark:border-amber-500 dark:bg-amber-500/5 dark:text-amber-500 dark:shadow-amber-500/10 transition-colors cursor-default"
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
                      letterClassName="text-transparent bg-clip-text shimmer-text"
                      showCursor={true}
                    />
                  </span>
                </h1>
              </motion.div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={language}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed"
                >
                  {t.subtitle}
                </motion.p>
              </AnimatePresence>

              <div className="relative p-8 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-primary/20 bg-primary/5 pointer-events-none -z-10 scale-125 border-dashed" />
                <motion.div
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.15 }}
                  className="flex justify-center"
                >
                  <MagneticButton
                    onClick={() => navigate("/login")}
                    className="group/btn rounded-full h-14 px-10 text-lg font-bold flex items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
                  >
                    {t.getStarted}
                    <span className="inline-block transition-transform duration-300 group-hover/btn:translate-x-2">
                      <ArrowRight className="w-5 h-5" />
                    </span>
                  </MagneticButton>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Center Lottie Showcase */}
          <motion.div
            ref={databaseSectionRef}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            style={{ y: heroY }}
            className="w-full max-w-2xl mx-auto relative z-10 mt-12 flex flex-col items-center will-change-transform"
          >
            <div
              className="absolute inset-0 rounded-full -z-10 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--primary) 16%, transparent) 0%, transparent 68%)",
              }}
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
              delay={0.6}
            />
            <FloatingBadge
              icon={<MonitorSmartphone className="w-5 h-5" />}
              text="Asset Tracking"
              className="bottom-20 left-4 md:left-8"
              delay={1.2}
            />
            <div className="relative w-full max-w-md min-h-[280px] sm:min-h-[340px] flex items-center justify-center">
              {databaseAnimData ? (
                <Lottie
                  lottieRef={databaseLottieRef}
                  animationData={databaseAnimData}
                  className="w-full h-auto opacity-95 relative z-10"
                />
              ) : (
                <div className="w-48 h-48 rounded-full border border-dashed border-primary/25 bg-primary/5 animate-pulse" />
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="w-full max-w-xl mt-6 py-4 px-8 rounded-2xl bg-card/75 backdrop-blur-md border border-primary/20 shadow-xl flex items-center justify-center relative z-20"
            >
              <h3 className="text-lg md:text-xl font-black tracking-widest text-foreground/80 dark:text-blue-400 uppercase">
                TOYO INK INDONESIA
              </h3>
            </motion.div>
          </motion.div>

          {/* Features Grid */}
          <div className="mt-32 relative z-20">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45 }}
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
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45 }}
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

        {/* Technical Support Banner + Logo WhatsApp Besar di Pojok Atas Kanan */}
        <div
          ref={supportSectionRef}
          className="relative max-w-6xl mx-auto px-4 w-full z-30 mt-10"
        >
          {/* Robot Lottie di Pojok Atas Kiri */}
          <div className="absolute -top-16 -left-4 sm:-left-6 sm:-top-16 w-36 h-36 sm:w-40 sm:h-40 z-20 filter drop-shadow-md hover:scale-110 transition-transform duration-300 dark:invert dark:brightness-150 flex items-center justify-center pointer-events-none">
            {robotAnimData && (
              <Lottie
                lottieRef={robotLottieRef}
                animationData={robotAnimData}
                loop={true}
                className="w-full h-full"
              />
            )}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            whileHover={{
              y: -4,
              boxShadow: "0 20px 40px -15px rgba(59, 130, 246, 0.15)",
            }}
            className="relative pl-24 pr-6 sm:pr-12 pt-7 pb-6 rounded-2xl bg-card/75 backdrop-blur-md border border-border/40 text-left shadow-md overflow-visible flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300"
          >
            {/* Logo WhatsApp Besar di Pojok Atas Kanan Card + Hover Popover Pilihan Kontak */}
            <div
              className="absolute -top-8 -right-3 sm:-top-10 sm:-right-5 z-40"
              onMouseEnter={() => setWaMenuOpen(true)}
              onMouseLeave={() => setWaMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setWaMenuOpen((prev) => !prev)}
                aria-label={t.whatsappMenuTitle}
                className="group w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-slate-900/95 hover:bg-emerald-50 dark:hover:bg-slate-800 border-2 border-emerald-500/40 hover:border-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-500/20 hover:shadow-2xl hover:shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                <WhatsAppLogo className="w-10 h-10 sm:w-12 sm:h-12 transition-transform duration-200 group-hover:scale-110" />
              </button>

              <AnimatePresence>
                {waMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="absolute bottom-full right-0 pb-3 w-72 sm:w-80 z-50"
                  >
                    <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-emerald-500/30 dark:border-emerald-500/25 shadow-2xl shadow-emerald-950/15 p-2.5 space-y-1.5">
                      <div className="px-2.5 py-1 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          {t.whatsappMenuTitle}
                        </span>
                      </div>

                      {t.whatsappContacts.map((contact) => (
                        <a
                          key={contact.href}
                          href={contact.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group/item flex items-center justify-between gap-2.5 p-2.5 rounded-xl hover:bg-emerald-500/10 dark:hover:bg-emerald-500/15 border border-transparent hover:border-emerald-500/25 transition-all cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                              <WhatsAppLogo className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 text-left">
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                {contact.name}
                              </div>
                              <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                ({contact.division})
                              </div>
                              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                                {contact.phone}
                              </div>
                            </div>
                          </div>

                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover/item:text-emerald-600 dark:group-hover/item:text-emerald-400 shrink-0 transition-colors" />
                        </a>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Kiri: Informasi Technical Support */}
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <motion.h4
                  animate={{
                    y: [0, -5, 0],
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

              <p className="text-xs text-muted-foreground leading-relaxed text-left mb-1">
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
              </p>
            </div>

{/* Kanan: Tombol Hubungi IT Support + Logo Gmail Transparan */}
<div className="flex-shrink-0 pt-2 sm:pt-3 relative z-20">
  <a
    href="https://mail.google.com/mail/?view=cm&fs=1&to=it@toyoink.co.id&su=Technical%20Support%20Helpdesk"
    target="_blank"
    rel="noopener noreferrer"
    className="group inline-flex items-center justify-center gap-2.5 pl-4 pr-2.5 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-all cursor-pointer shadow-md"
  >
    <span>
      {language === "ja"
        ? "ITサポートに連絡"
        : language === "en"
        ? "Contact IT Support"
        : "Hubungi IT Support"}
    </span>
    <span className="w-7 h-7 rounded-full bg-white/20 group-hover:bg-white/30 backdrop-blur-sm ring-1 ring-white/30 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-110">
      <GmailLogo className="w-4 h-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]" />
    </span>
  </a>
</div>
          </motion.div>
        </div>

        {/* Footer */}
        <footer className="mt-20 border-t border-border/40 bg-card/75 backdrop-blur-sm py-6 text-center text-muted-foreground relative z-20">
          <div className="flex justify-center items-center mb-4">
            <div className="mx-auto block relative select-none pointer-events-none">
              <img
                src={ArtienceLogo}
                alt="Artience Logo"
                loading="lazy"
                decoding="async"
                className="h-7 w-auto object-contain mx-auto block filter-none transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              {language === "ja"
                ? "著作権 © 2026 PT. Toyo Ink Indonesia."
                : language === "id"
                ? "Hak Cipta © 2026 PT. Toyo Ink Indonesia."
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
              Project by Lukman Pirmansah (IT)
            </p>
          </div>
        </footer>
      </div>

      {/* Scroll To Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 30 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: {
                type: "spring",
                stiffness: 160,
                damping: 18,
              },
            }}
            exit={{
              opacity: 0,
              scale: 0.5,
              y: 30,
              transition: { duration: 0.25 },
            }}
            whileHover={{ scale: 1.1, y: -4 }}
            whileTap={{ scale: 0.94 }}
            onClick={scrollToTop}
            className="fixed z-[100] w-12 h-12 md:w-14 md:h-14 rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/30 flex items-center justify-center transition-colors cursor-pointer"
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