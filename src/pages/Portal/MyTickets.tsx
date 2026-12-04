import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getTickets, type Ticket } from "@/services/api/tickets";
import { format } from "date-fns";

const translations = {
  en: {
    pageTitle: "My Tickets",
    pageSubtitle: "View and track the status of all your support requests.",
    btnCreate: "Create New Ticket",
    statusOutstanding: "Outstanding",
    statusProgress: "On Progress",
    statusCompleted: "Completed",
    statusCancelled: "Cancelled",
    lblCreated: "Created:",
    lblCategory: "Category:",
    statusAll: "All Tickets",
    emptyMsg: "No tickets found.",
  },
  id: {
    pageTitle: "Tiket Saya",
    pageSubtitle:
      "Lihat dan lacak status semua permintaan dukungan Anda.",
    btnCreate: "Buat Tiket Baru",
    statusOutstanding: "Belum Diproses",
    statusProgress: "Dalam Proses",
    statusCompleted: "Selesai",
    statusCancelled: "Dibatalkan",
    lblCreated: "Dibuat:",
    lblCategory: "Kategori:",
    statusAll: "Semua Tiket",
    emptyMsg: "Tidak ada tiket ditemukan.",
  },
  ja: {
    pageTitle: "マイチケット",
    pageSubtitle:
      "すべてのサポートリクエストのステータスを表示および追跡します。",
    btnCreate: "新しいチケットを作成",
    statusOutstanding: "未対応",
    statusProgress: "進行中",
    statusCompleted: "完了",
    statusCancelled: "キャンセル済み",
    lblCreated: "作成日:",
    lblCategory: "カテゴリ:",
    statusAll: "すべてのチケット",
    emptyMsg: "チケットは見つかりません。",
  },
};

export default function MyTickets() {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = translations[activeLang] || translations.en;

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilterState] = useState<
    "ALL" | "OUTSTANDING" | "PROGRESS" | "COMPLETED" | "CANCELLED"
  >(() => {
    const saved = sessionStorage.getItem("my_tickets_active_filter");
    return (saved as any) || "ALL";
  });

  const setActiveFilter = (
    filter: "ALL" | "OUTSTANDING" | "PROGRESS" | "COMPLETED" | "CANCELLED"
  ) => {
    setActiveFilterState(filter);
    sessionStorage.setItem("my_tickets_active_filter", filter);
  };

  useEffect(() => {
    async function loadAllTickets() {
      setLoading(true);
      try {
        const apiData = await getTickets();
        setTickets(Array.isArray(apiData) ? apiData : []);
      } catch (err) {
        console.error("Failed to fetch portal tickets:", err);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    }

    loadAllTickets();
  }, []);

  const normStatus = (st: string) =>
    String(st || "")
      .toUpperCase()
      .replace(/_/g, " ");

  const activeTicketsCount = tickets.filter(
    (t) => normStatus(t.status) !== "CANCELLED"
  ).length;
  const outstandingCount = tickets.filter(
    (t) => normStatus(t.status) === "OPEN"
  ).length;
  const progressCount = tickets.filter((t) =>
    ["PENDING", "IN PROGRESS", "WAITING FOR USER"].includes(
      normStatus(t.status)
    )
  ).length;
  const completedCount = tickets.filter((t) =>
    ["CLOSED", "RESOLVED"].includes(normStatus(t.status))
  ).length;
  const cancelledCount = tickets.filter(
    (t) => normStatus(t.status) === "CANCELLED"
  ).length;

  const filteredTickets = tickets.filter((ticket) => {
    const st = normStatus(ticket.status);
    if (activeFilter === "ALL") return st !== "CANCELLED";
    if (activeFilter === "OUTSTANDING") return st === "OPEN";
    if (activeFilter === "PROGRESS") {
      return ["PENDING", "IN PROGRESS", "WAITING FOR USER"].includes(st);
    }
    if (activeFilter === "COMPLETED") {
      return ["CLOSED", "RESOLVED"].includes(st);
    }
    if (activeFilter === "CANCELLED") return st === "CANCELLED";
    return true;
  });

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 px-4 sm:px-6 py-6 animate-pageEntrance">
      {/* HEADER UTAMA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="text-left">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            {lang.pageTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {lang.pageSubtitle}
          </p>
        </div>
        <Link to="/portal/tickets/new" className="inline-block flex-shrink-0">
          <Button className="h-10 rounded-xl px-4 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 hover:-translate-y-0.5 transition-all duration-300 gap-2 flex items-center justify-center cursor-pointer">
            <PlusCircle className="h-4 w-4" />
            {lang.btnCreate}
          </Button>
        </Link>
      </div>

      {/* FILTER STATUS BAR */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 bg-slate-100/60 dark:bg-slate-900/40 p-2 rounded-2xl border border-slate-200/50 dark:border-slate-800/80">
        <button
          onClick={() => setActiveFilter("ALL")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
            activeFilter === "ALL"
              ? "bg-blue-600 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
          }`}
        >
          <span>{lang.statusAll}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
              activeFilter === "ALL"
                ? "bg-white/20 text-white"
                : "bg-slate-100 dark:bg-slate-800"
            }`}
          >
            {activeTicketsCount}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter("OUTSTANDING")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
            activeFilter === "OUTSTANDING"
              ? "bg-amber-500 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
          }`}
        >
          <Clock
            className={`h-3.5 w-3.5 ${
              activeFilter === "OUTSTANDING" ? "text-white" : "text-slate-400"
            }`}
          />
          <span>{lang.statusOutstanding}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
              activeFilter === "OUTSTANDING"
                ? "bg-white/20 text-white"
                : "bg-slate-100 dark:bg-slate-800"
            }`}
          >
            {outstandingCount}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter("PROGRESS")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
            activeFilter === "PROGRESS"
              ? "bg-blue-500 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
          }`}
        >
          <AlertCircle
            className={`h-3.5 w-3.5 ${
              activeFilter === "PROGRESS" ? "text-white" : "text-blue-500"
            }`}
          />
          <span>{lang.statusProgress}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
              activeFilter === "PROGRESS"
                ? "bg-white/20 text-white"
                : "bg-blue-50 dark:bg-blue-950 text-blue-400"
            }`}
          >
            {progressCount}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter("COMPLETED")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
            activeFilter === "COMPLETED"
              ? "bg-emerald-600 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
          }`}
        >
          <CheckCircle2
            className={`h-3.5 w-3.5 ${
              activeFilter === "COMPLETED" ? "text-white" : "text-emerald-500"
            }`}
          />
          <span>{lang.statusCompleted}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
              activeFilter === "COMPLETED"
                ? "bg-white/20 text-white"
                : "bg-emerald-50 dark:bg-emerald-950 text-emerald-400"
            }`}
          >
            {completedCount}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter("CANCELLED")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-200 cursor-pointer ${
            activeFilter === "CANCELLED"
              ? "bg-rose-600 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
          }`}
        >
          <XCircle
            className={`h-3.5 w-3.5 ${
              activeFilter === "CANCELLED" ? "text-white" : "text-rose-500"
            }`}
          />
          <span>{lang.statusCancelled}</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
              activeFilter === "CANCELLED"
                ? "bg-white/20 text-white"
                : "bg-rose-50 dark:bg-rose-950 text-rose-400"
            }`}
          >
            {cancelledCount}
          </span>
        </button>
      </div>

      {/* RENDER LIST KARTU TIKET */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 text-sm text-slate-500 font-semibold animate-pulse">
            Loading tickets...
          </div>
        ) : filteredTickets.length > 0 ? (
          filteredTickets.map((ticket) => {
            const st = normStatus(ticket.status);
            return (
              <Link
                key={ticket.id || ticket.ticketNumber}
                to={`/portal/tickets/${ticket.id || ticket.ticketNumber}`}
                className="block"
              >
                <Card className="group relative rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 shadow-xs hover:shadow-md hover:border-blue-400 dark:hover:border-blue-600 transition-all duration-300 overflow-hidden text-left cursor-pointer">
                  <CardContent className="p-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-3 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold font-mono tracking-wide text-slate-400 dark:text-slate-500">
                          {ticket.ticketNumber || `TKT-${ticket.id}`}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wider border ${
                            ticket.priority === "CRITICAL"
                              ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/40"
                              : ticket.priority === "HIGH"
                              ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/40"
                              : "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/40"
                          }`}
                        >
                          {ticket.priority}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wider border ${
                            ["CLOSED", "RESOLVED"].includes(st)
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/40"
                              : st === "CANCELLED"
                              ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/40"
                              : ["PENDING", "IN PROGRESS"].includes(st)
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/40"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/40"
                          }`}
                        >
                          {st}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200">
                          {ticket.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                          {ticket.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 border-slate-100 dark:border-slate-800 pt-3 md:pt-0 gap-2 flex-shrink-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        <span>{lang.lblCreated}</span>
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          {ticket.createdAt
                            ? format(new Date(ticket.createdAt), "MMM d, yyyy")
                            : "-"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        <span>{lang.lblCategory}</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200/40 dark:border-slate-800/60 font-semibold text-slate-600 dark:text-slate-400">
                          {ticket.category?.name || "General"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed rounded-2xl p-6 text-sm text-muted-foreground font-semibold">
            {lang.emptyMsg}
          </div>
        )}
      </div>
    </div>
  );
}