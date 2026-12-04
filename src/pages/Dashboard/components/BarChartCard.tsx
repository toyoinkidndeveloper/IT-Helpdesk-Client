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
import { BarChart3 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { exportAestheticExcel } from "@/utils/exportChartExcel";

interface BarChartItem {
  name: string;
  value: number;
  fill?: string;
}

interface BarChartCardProps {
  title: string;
  description?: string;
  data: BarChartItem[];
  seriesName?: string;
  colors?: string[];
  colorMap?: Record<string, string>;
  height?: string;
  selectedDepartment?: string;
}

const defaultColorMap: Record<string, string> = {
  "Manual Company": "#f97316",
  "Manual Halal": "#991b1b",
  Procedure: "#22c55e",
  Standard: "#2563eb",
  "Work Instruction": "#7e22ce",
  Form: "#b45309",
};

const resolveBarColor = (
  name: string,
  colorMap: Record<string, string>,
  fill?: string
): string => {
  if (colorMap[name]) return colorMap[name];
  const lower = name.toLowerCase();
  for (const [key, color] of Object.entries(colorMap)) {
    if (lower.includes(key.toLowerCase())) return color;
  }
  return fill || "#8884d8";
};

const BarChartCard: React.FC<BarChartCardProps> = ({
  title,
  description,
  data,
  seriesName = "Total Document",
  colors,
  colorMap,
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
      id: "Data_Tiket_Minggu_Ini",
      en: "Weekly_Tickets_Data",
      ja: "今週のチケットデータ",
    }[currentLang] || "Data_Tiket_Minggu_Ini";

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
              ? "Laporan Volume Tiket Mingguan"
              : currentLang === "ja"
              ? "週間チケット件数レポート"
              : "Weekly Tickets Volume Report",
          categoryColumnLabel:
            currentLang === "id" ? "Hari" : currentLang === "ja" ? "曜日" : "Day",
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

  const categories = data.map((d) => d.name);
  const values = data.map((d) => d.value);
  const mergedColorMap = { ...defaultColorMap, ...colorMap };
  const resolvedColors =
    colors ||
    data.map((d) => resolveBarColor(d.name, mergedColorMap, d.fill));

  const series = [{ name: seriesName, data: values }];
  const maxVal = Math.max(...values, 1);

  const options: ApexOptions = {
    chart: {
      type: "bar",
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
        speed: 800,
        animateGradually: { enabled: true, delay: 100 },
        dynamicAnimation: { enabled: true, speed: 400 },
      },
    },
    theme: {
      mode: isDark ? "dark" : "light",
    },
    plotOptions: {
      bar: {
        borderRadius: 8,
        borderRadiusApplication: "end",
        horizontal: false,
        columnWidth: "52%",
        distributed: true,
        dataLabels: { position: "top" },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (val: number) => val.toString(),
      style: {
        fontSize: "13px",
        fontWeight: 700,
        colors: [isDark ? "#f1f5f9" : "#334155"],
      },
      offsetY: -22,
    },
    xaxis: {
      categories,
      labels: {
        style: {
          fontSize: "13px",
          fontWeight: 500,
          colors: isDark ? "#cbd5e1" : "#475569",
        },
        rotate: -45,
        rotateAlways: categories.length > 4,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      max: maxVal <= 5 ? maxVal + 2 : undefined,
      forceNiceScale: true,
      labels: {
        formatter: (val: number) => Math.round(val).toString(),
        style: {
          fontSize: "13px",
          colors: [isDark ? "#94a3b8" : "#64748b"],
        },
      },
      title: {
        text: "Total Document",
        style: {
          fontSize: "13px",
          fontWeight: 600,
          color: isDark ? "#cbd5e1" : "#475569",
        },
      },
    },
    colors: resolvedColors,
    legend: {
      position: "bottom",
      labels: {
        colors: isDark ? "#cbd5e1" : "#475569",
      },
    },
    grid: {
      borderColor: isDark ? "#1e293b" : "#f1f5f9",
      strokeDashArray: 5,
      xaxis: { lines: { show: false } },
      padding: { bottom: 15 },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
    },
    fill: {
      type: "solid",
      opacity: 0.9,
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.25 } }}
      className="group"
    >
      <Card className="relative overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-lg hover:shadow-2xl transition-all duration-500">
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 rounded-t-xl pointer-events-none" />
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl group-hover:bg-emerald-400/20 transition-colors duration-700 pointer-events-none" />
        <CardHeader className="pb-2 pt-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-100 dark:border-emerald-800/50">
                  <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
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
            className="w-full transition-transform duration-500 group-hover:scale-[1.01]"
          >
            <Chart
              key={`${isDark ? "bar-dark" : "bar-light"}-${currentLang}`}
              options={options}
              series={series}
              type="bar"
              height="100%"
              width="100%"
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default BarChartCard;