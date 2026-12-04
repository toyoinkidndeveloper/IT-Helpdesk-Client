import React, { useEffect, useRef, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import Chart from "react-apexcharts";
import { ApexOptions } from "apexcharts";
import { motion } from "framer-motion";
import { PieChart } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { exportAestheticExcel } from "@/utils/exportChartExcel";

interface PieChartItem {
  name: string;
  value: number;
  fill?: string;
}

interface PieChartCardProps {
  title: string;
  description?: string;
  data: PieChartItem[];
  colors?: string[];
  height?: string;
  selectedDepartment?: string;
}

const defaultColorMap: Record<string, string> = {
  internal: "#3b82f6",
  external: "#f97316",
};

const resolveColor = (name: string, fill?: string): string => {
  const lower = name.toLowerCase();
  for (const [key, color] of Object.entries(defaultColorMap)) {
    if (lower.includes(key)) return color;
  }
  return fill || "#8884d8";
};

const PieChartCard: React.FC<PieChartCardProps> = ({
  title,
  description,
  data,
  colors,
  height = "350px",
  selectedDepartment = "all",
}) => {
  const { language } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    const checkDark = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    window.addEventListener("theme-change", checkDark);
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      window.removeEventListener("theme-change", checkDark);
      observer.disconnect();
    };
  }, []);

  const exportFileName =
    {
      id: "Data_Tiket_Per_Kategori",
      en: "Tickets_By_Category_Data",
      ja: "カテゴリ別チケットデータ",
    }[currentLang] || "Data_Tiket_Per_Kategori";

  // Mencegat klik tombol "Download CSV" pada menu hamburger ApexCharts agar menghasilkan Excel (.xlsx) estetik
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMenuClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const csvBtn = target.closest(".apexcharts-menu-item.exportCSV");
      if (csvBtn) {
        e.preventDefault();
        e.stopPropagation();
        const menu = container.querySelector(".apexcharts-menu");
        if (menu) menu.classList.remove("apexcharts-menu-open");

        exportAestheticExcel({
          fileName: exportFileName,
          reportTitle:
            currentLang === "id"
              ? "Laporan Tiket Berdasarkan Kategori"
              : currentLang === "ja"
              ? "カテゴリ別チケットレポート"
              : "Tickets By Category Report",
          categoryColumnLabel:
            currentLang === "id"
              ? "Kategori Tiket"
              : currentLang === "ja"
              ? "カテゴリ"
              : "Ticket Category",
          valueColumnLabel:
            currentLang === "id"
              ? "Jumlah Tiket"
              : currentLang === "ja"
              ? "チケット数"
              : "Total Tickets",
          summaryData: data,
          selectedDepartment,
          language: currentLang,
        });
      }
    };

    container.addEventListener("click", handleMenuClick, true);
    return () => container.removeEventListener("click", handleMenuClick, true);
  }, [data, exportFileName, currentLang, selectedDepartment]);

  const series = data.map((d) => d.value);
  const labels = data.map((d) => d.name);
  const resolvedColors =
    colors || data.map((d) => resolveColor(d.name, d.fill));

  const options: ApexOptions = {
    chart: {
      type: "pie",
      background: "transparent",
      foreColor: isDark ? "#cbd5e1" : "#475569",
      toolbar: {
        show: true,
        export: {
          csv: { filename: exportFileName },
          svg: { filename: exportFileName },
          png: { filename: exportFileName },
        },
      },
      animations: {
        enabled: true,
        speed: 900,
        animateGradually: { enabled: true, delay: 150 },
        dynamicAnimation: { enabled: true, speed: 500 },
      },
    },
    theme: {
      mode: isDark ? "dark" : "light",
    },
    labels,
    colors: resolvedColors,
    stroke: {
      width: 2,
      colors: [isDark ? "#0f172a" : "#ffffff"],
    },
    legend: {
      position: "bottom",
      labels: {
        colors: isDark ? "#cbd5e1" : "#475569",
      },
      onItemClick: { toggleDataSeries: true },
      onItemHover: { highlightDataSeries: true },
      formatter: (legendName: string, opts?: any) => {
        const idx = opts?.seriesIndex ?? 0;
        return `${legendName}: ${series[idx] ?? 0}`;
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (_val: number, opts: any) => {
        const count = series[opts.seriesIndex];
        return count.toString();
      },
      style: {
        fontSize: "14px",
        fontWeight: 700,
        colors: ["#ffffff"],
      },
      dropShadow: { enabled: true, blur: 3, opacity: 0.35 },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: { formatter: (val: number) => `${val} Tickets` },
    },
    plotOptions: {
      pie: {
        expandOnClick: true,
        donut: { size: "0%" },
      },
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.25 } }}
      className="group"
    >
      <Card className="relative overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-lg hover:shadow-2xl transition-all duration-500">
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-t-xl pointer-events-none" />
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400/10 rounded-full blur-3xl group-hover:bg-blue-400/20 transition-colors duration-700 pointer-events-none" />
        <CardHeader className="pb-2 pt-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/70 border border-blue-100 dark:border-blue-800/50">
                  <PieChart className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100">
                  {title}
                </CardTitle>
              </div>
              {description && (
                <CardDescription className="text-xs text-slate-500 dark:text-slate-400 ml-9">
                  {description}
                </CardDescription>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/60 dark:border-emerald-800/60 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-3">
          <div
            ref={containerRef}
            style={{ height }}
            className="w-full transition-transform duration-500 group-hover:scale-[1.02]"
          >
            <Chart
              key={`${isDark ? "pie-dark" : "pie-light"}-${currentLang}`}
              options={options}
              series={series}
              type="pie"
              height="100%"
              width="100%"
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default PieChartCard;