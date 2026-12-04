import React from "react";
import { useLanguage } from "@/context/LanguageContext";

const footerTranslations = {
  en: {
    company: "Copyright © 2026 PT. Toyo Ink Indonesia.",
    rights: "All rights reserved.",
    credit: "Project by Lukman Pirmansyah (IT)",
  },
  id: {
    company: "Hak Cipta © 2026 PT. Toyo Ink Indonesia.",
    rights: "Hak cipta dilindungi undang-undang.",
    credit: "Project by Lukman Pirmansyah (IT)",
  },
  ja: {
    company: "著作権 © 2026 PT. Toyo Ink Indonesia.",
    rights: "無断転載を禁じます。",
    credit: "Project by Lukman Pirmansyah (IT)",
  },
};

export function AppFooter() {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const text = footerTranslations[activeLang] || footerTranslations.en;

  return (
    <footer className="w-full py-6 px-4 mt-auto border-t border-slate-200/60 dark:border-slate-800/80 text-center">
      <div className="space-y-1">
        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
          {text.company}
        </p>
        <p className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-400">
          {text.rights}
        </p>
        <p className="text-[11px] sm:text-xs text-slate-400/90 dark:text-slate-500">
          {text.credit}
        </p>
      </div>
    </footer>
  );
}