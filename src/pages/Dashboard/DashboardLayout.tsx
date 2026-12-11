import React, { useEffect, useState, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getDashboardData } from "@/services/api/dashboard";
import { getDepartments } from "@/services/api/departments";
import PieChartCard from "./components/PieChartCard";
import BarChartCard from "./components/BarChartCard";
import DashboardStats from "./components/DashboardStats";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, LayoutDashboard } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import Layout from "@/components/layout/layout";

interface Department {
  id: number | string;
  name: string;
}

interface DashboardData {
  pieChart: { name: string; value: number; fill: string }[];
  barChart: { name: string; value: number; fill: string }[];
  documentStatus: Record<string, number>;
  canViewAll: boolean;
}

const DashboardLayout: React.FC = () => {
  const { language, t } = useLanguage();
  const authUser = useSelector((state: RootState) => state.authUser?.user);
  const roleName =
    typeof authUser?.role === "object"
      ? (authUser.role as any)?.name
      : authUser?.role;
  const currentRole = String(roleName || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const showSidebarMenu = [
    "admin",
    "systemadmin",
    "administrator",
    "superadmin",
  ].includes(currentRole);

  const dashText = {
    id: {
      title: "Dasbor",
      monitoring: "Pemantauan Dashboard",
      liveDescription: "Pemantauan dan analitik sistem secara langsung.",
      filterBy: "Filter:",
      allDepartments: "Semua Departemen",
    },
    en: {
      title: "Dashboard",
      monitoring: "Dashboard Monitoring",
      liveDescription: "Live system monitoring and analytics.",
      filterBy: "Filter:",
      allDepartments: "All Departments",
    },
    ja: {
      title: "ダッシュボード",
      monitoring: "ダッシュボード監視",
      liveDescription: "システムのリアルタイム監視と分析。",
      filterBy: "フィルター:",
      allDepartments: "すべての部署",
    },
  }[language || "id"] || {
    title: "Dasbor",
    monitoring: "Pemantauan Dashboard",
    liveDescription: "Pemantauan dan analitik sistem secara langsung.",
    filterBy: "Filter:",
    allDepartments: "Semua Departemen",
  };

  const tr = (key: string, fallback: string) => {
    const translated = t(key);
    return !translated || translated === key ? fallback : translated;
  };

  const pageTitle = tr("dashboard.title", dashText.title);

  const [data, setData] = useState<DashboardData | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await getDepartments(1, 100);
      setDepartments(
        Array.isArray(res?.departments) ? res.departments : []
      );
    } catch (error) {
      console.error("Failed to fetch departments:", error);
    }
  }, []);

  const fetchDashboardData = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const result = await getDashboardData(selectedDepartment);
        setData(result?.data || result);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [selectedDepartment]
  );

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useEffect(() => {
    fetchDashboardData(false);

    const handleSync = () => fetchDashboardData(true);
    window.addEventListener("tickets-updated", handleSync);
    window.addEventListener("storage", handleSync);
    const interval = setInterval(() => fetchDashboardData(true), 5000);

    return () => {
      window.removeEventListener("tickets-updated", handleSync);
      window.removeEventListener("storage", handleSync);
      clearInterval(interval);
    };
  }, [fetchDashboardData]);

  const handleFilterChange = (value: string) => {
    setSelectedDepartment(value);
  };

  if (loading && !data) {
    return (
      <Layout title={pageTitle} showSidebar={showSidebarMenu}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
          <div className="flex items-center gap-4">
            <div className="skeleton w-12 h-12 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            <div className="space-y-2">
              <div className="skeleton w-56 h-7 rounded-lg bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              <div className="skeleton w-40 h-4 rounded-lg bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="skeleton h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse"
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={pageTitle} showSidebar={showSidebarMenu}>
      <div className="relative min-h-screen pb-12 w-full transition-colors duration-300">
        <div className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px]" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8"
        >
          {/* Dashboard Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-100/80 dark:border-blue-900/50 rounded-2xl shadow-2xs">
                <LayoutDashboard className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="text-left">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800 dark:text-white">
                  {dashText.monitoring}
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 text-xs sm:text-sm font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  {tr("dashboard.liveDescription", dashText.liveDescription)}
                </p>
              </div>
            </div>

            {/* Department Filter */}
            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <div className="hidden sm:flex items-center text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                <Filter className="w-4 h-4 mr-1.5 text-slate-400" />
                {tr("dashboard.filterBy", dashText.filterBy)}
              </div>
              <div className="w-full md:w-[220px]">
                <Select
                  value={selectedDepartment}
                  onValueChange={handleFilterChange}
                >
                  <SelectTrigger className="bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700 transition-all rounded-xl h-10 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer">
                    <SelectValue
                      placeholder={tr(
                        "dashboard.allDepartments",
                        dashText.allDepartments
                      )}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl shadow-xl">
                    <SelectItem
                      value="all"
                      className="hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg mx-1 my-0.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {tr("dashboard.allDepartments", dashText.allDepartments)}
                    </SelectItem>
                    {departments.map((dept) => (
                      <SelectItem
                        key={dept.id}
                        value={dept.id.toString()}
                        className="hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg mx-1 my-0.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Stats Cards Section */}
          <AnimatePresence mode="wait">
            {!loading && data && (
              <motion.div
                key={selectedDepartment}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <DashboardStats status={data.documentStatus} />

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    <PieChartCard
                      title="Tickets by Category"
                      description="Distribution of ticket categories"
                      data={data.pieChart}
                      selectedDepartment={selectedDepartment}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    <BarChartCard
                      title="Tickets Volume (Weekly)"
                      description="Tickets opened over the week"
                      data={data.barChart}
                      selectedDepartment={selectedDepartment}
                    />
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </Layout>
  );
};

export default DashboardLayout;