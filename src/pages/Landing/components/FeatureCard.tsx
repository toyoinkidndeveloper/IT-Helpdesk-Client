import React, { useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionTemplate,
  useSpring,
} from "framer-motion";
import * as LucideIcons from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface FeatureCardProps {
  feature: {
    iconName: string;
    title: { en: string; id: string; ja: string };
    description: { en: string; id: string; ja: string };
  };
  index: number;
}

export function FeatureCard({ feature, index }: FeatureCardProps) {
  const { language } = useLanguage();
  const currentLang = (language || "en") as "en" | "id" | "ja";

  const [isClicked, setIsClicked] = useState(false);

  // Motion values untuk Spotlight & Efek Tilt 3D
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  // Menggunakan spring agar gerakan mengikuti kursor terasa membal & sangat halus
  const springConfig = { damping: 20, stiffness: 300, mass: 0.5 };
  const smoothRotateX = useSpring(rotateX, springConfig);
  const smoothRotateY = useSpring(rotateY, springConfig);

  const IconComponent =
    (LucideIcons as any)[feature.iconName] || LucideIcons.HelpCircle;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Posisi mouse relatif terhadap kartu
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    mouseX.set(x);
    mouseY.set(y);

    // Kalkulasi persentase dari tengah (-1 hingga 1) untuk kemiringan
    const xPct = (x / width - 0.5) * 2;
    const yPct = (y / height - 0.5) * 2;
    
    // Mengatur derajat kemiringan maksimal (misal: 6 derajat)
    rotateX.set(yPct * -6); // y dibalik agar kemiringan natural (atas-bawah)
    rotateY.set(xPct * 6);  // x mengatur kemiringan kiri-kanan
  }

  function handleMouseLeave() {
    // Kembalikan ke posisi datar saat kursor keluar
    rotateX.set(0);
    rotateY.set(0);
  }

  const handleCardClick = () => {
    setIsClicked(true);
    setTimeout(() => {
      setIsClicked(false);
    }, 500);
  };

  const getGlowStyles = (idx: number) => {
    switch (idx) {
      case 0:
        return {
          bg: "bg-blue-50 dark:bg-blue-950/40",
          text: "text-blue-600 dark:text-blue-400",
          accentTop:
            "bg-gradient-to-b from-teal-200/50 via-emerald-100/30 to-transparent dark:from-teal-900/30",
          borderBeam:
            "bg-[conic-gradient(from_0deg,#2dd4bf_0deg,transparent_60deg,transparent_300deg,#34d399_360deg)]",
          shadow: "rgba(45, 212, 191, 0.35)",
        };
      case 1:
        return {
          bg: "bg-indigo-50 dark:bg-indigo-950/40",
          text: "text-slate-900 dark:text-white",
          accentTop:
            "bg-gradient-to-b from-blue-100/40 via-indigo-50/20 to-transparent dark:from-blue-900/20",
          borderBeam:
            "bg-[conic-gradient(from_0deg,#60a5fa_0deg,transparent_60deg,transparent_300deg,#3b82f6_360deg)]",
          shadow: "rgba(59, 130, 246, 0.35)",
        };
      default:
        return {
          bg: "bg-purple-50 dark:bg-purple-950/40",
          text: "text-slate-900 dark:text-white",
          accentTop:
            "bg-gradient-to-b from-slate-100/50 to-transparent dark:from-slate-800/20",
          borderBeam:
            "bg-[conic-gradient(from_0deg,#93c5fd_0deg,transparent_60deg,transparent_300deg,#60a5fa_360deg)]",
          shadow: "rgba(147, 197, 253, 0.35)",
        };
    }
  };

  const themeStyle = getGlowStyles(index);

  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full h-full p-2 perspective-[1000px]" // Tambahan class perspective Tailwind
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleCardClick}
        style={{
          rotateX: smoothRotateX,
          rotateY: smoothRotateY,
          transformPerspective: 1000,
        }}
        whileTap={{
          scale: 0.96,
          transition: { type: "spring", stiffness: 400, damping: 15 },
        }}
        whileHover={{
          y: -6,
          transition: { duration: 0.2, ease: "easeOut" },
        }}
        animate={{
          boxShadow: isClicked
            ? `0 20px 40px -10px ${themeStyle.shadow}, 0 0 25px 4px ${themeStyle.shadow}`
            : "0 10px 30px -10px rgba(0, 0, 0, 0.05)",
          y: isClicked ? -4 : 0,
        }}
        className="h-full group relative cursor-pointer rounded-[26px] p-[1.5px] overflow-hidden text-left bg-slate-200/60 dark:bg-slate-800/80 transition-all duration-300"
      >
        {/* ANIMASI SINAR BERJALAN MENGELILINGI BINGKAI */}
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className={`absolute -inset-[150%] z-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${themeStyle.borderBeam}`}
        />

        {/* INNER CARD CONTAINER */}
        <div className="relative z-10 h-full min-h-[220px] rounded-[24.5px] bg-white dark:bg-slate-900/90 p-8 flex flex-col justify-start items-start gap-5 overflow-hidden">
          
          {/* AKSEN GRADASI SINAR LATAR ATAS */}
          <div
            className={`absolute top-0 left-0 right-0 h-32 pointer-events-none transition-opacity duration-500 ${themeStyle.accentTop} opacity-70 group-hover:opacity-100`}
          />

          {/* SPOTLIGHT MOUSE KURSOR */}
          <motion.div
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-300 z-0"
            style={{
              background: useMotionTemplate`radial-gradient(260px circle at ${mouseX}px ${mouseY}px, rgba(45, 212, 191, 0.08), transparent 80%)`,
            }}
          />

          {/* IKON BULAT AKSEN */}
          <div
            className={`w-10 h-10 rounded-full ${themeStyle.bg} ${themeStyle.text} flex items-center justify-center group-hover:scale-110 transition-all duration-300 flex-shrink-0 shadow-xs z-10`}
          >
            <IconComponent className="h-4 w-4" />
          </div>

          {/* JUDUL & DESKRIPSI */}
          <div className="space-y-2 flex-1 flex flex-col justify-start items-start w-full z-10">
            <h3
              className={`text-base font-bold tracking-tight ${themeStyle.text} transition-colors duration-200`}
            >
              {feature.title[currentLang] || feature.title["en"]}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed max-w-[98%]">
              {feature.description[currentLang] || feature.description["en"]}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}