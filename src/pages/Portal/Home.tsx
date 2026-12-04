import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { PlusCircle, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { useLanguage } from "@/context/LanguageContext";

// DATA KAMUS PORTAL SINKRON KUSTOM KORPORAT
const portalTranslations = {
  en: {
    welcomeTitle: "How can we help you today?",
    welcomeSubtitle: "Welcome to the IT Helpdesk Portal. Choose an option below to create a new support request or track your existing tickets.",
    submitTitle: "Submit a Request",
    submitDesc: "Experiencing an issue or need IT assistance?",
    submitBtn: "Create New Ticket",
    trackTitle: "Track My Tickets",
    trackDesc: "View the status of your previous and ongoing requests.",
    trackBtn: "View My Tickets"
  },
  id: {
    welcomeTitle: "Ada yang bisa kami bantu hari ini?",
    welcomeSubtitle: "Selamat datang di Portal IT Helpdesk. Pilih opsi di bawah ini untuk membuat permintaan dukungan baru atau melacak tiket Anda yang sudah ada.",
    submitTitle: "Kirim Permintaan",
    submitDesc: "Mengalami kendala atau butuh bantuan dukungan IT?",
    submitBtn: "Buat Tiket Baru",
    trackTitle: "Lacak Tiket Saya",
    trackDesc: "Lihat status permintaan Anda sebelumnya dan yang sedang berlangsung.",
    trackBtn: "Lihat Tiket Saya"
  },
  ja: {
    welcomeTitle: "今日はどのようなお手伝いをしましょうか?",
    welcomeSubtitle: "ITヘルプデスクポータルへようこそ。以下のオプションから新しいサポートリクエストを作成するか、既存のチケットを追跡してください。",
    submitTitle: "リクエストを送信",
    submitDesc: "問題が発生しているか、ITサポートが必要ですか?",
    submitBtn: "新しいチケットを作成",
    trackTitle: "チケットの追跡",
    trackDesc: "過去および進行中のリクエストのステータスを表示します。",
    trackBtn: "マイチケットを表示"
  }
};

export default function PortalHome() {
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = portalTranslations[activeLang] || portalTranslations.en;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 flex flex-col items-center justify-center space-y-12">
      
      {/* HERO SECTION KEMBAR IDENTIK */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center space-y-3"
      >
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          {lang.welcomeTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed font-medium">
          {lang.welcomeSubtitle}
        </p>
      </motion.div>

      {/* DATA KARTU DISELARASKAN HORIZONTAL SEJAJAR */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-3xl auto-rows-fr">
        
        {/* KARTU 1: SUBMIT A REQUEST */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="h-full"
        >
          <Card className="flex flex-col justify-between h-full p-8 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-black/10 rounded-3xl text-left hover:shadow-md transition-all duration-300">
            <CardContent className="p-0 space-y-5 flex-1 flex flex-col items-start">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-500/5">
                <PlusCircle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold tracking-wide text-slate-800 dark:text-slate-100">
                  {lang.submitTitle}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed font-medium">
                  {lang.submitDesc}
                </CardDescription>
              </div>
            </CardContent>
            
            {/* Mengarah langsung ke http://localhost:5173/portal/tickets/new */}
            <Link to="/portal/tickets/new" className="block mt-8 w-full">
              <Button variant="outline" className="w-full h-10 rounded-xl text-xs font-bold transition-all duration-300 border-slate-200/80 bg-slate-50/50 hover:bg-slate-100 text-slate-700 dark:text-slate-300 shadow-3xs cursor-pointer">
                {lang.submitBtn}
              </Button>
            </Link>
          </Card>
        </motion.div>

        {/* KARTU 2: TRACK MY TICKETS */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="h-full"
        >
          <Card className="flex flex-col justify-between h-full p-8 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-black/10 rounded-3xl text-left hover:shadow-md transition-all duration-300">
            <CardContent className="p-0 space-y-5 flex-1 flex flex-col items-start">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-500/5">
                <ListTodo className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold tracking-wide text-slate-800 dark:text-slate-100">
                  {lang.trackTitle}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed font-medium">
                  {lang.trackDesc}
                </CardDescription>
              </div>
            </CardContent>
            
            {/* Mengarah langsung ke http://localhost:5173/portal/tickets */}
            <Link to="/portal/tickets" className="block mt-8 w-full">
              <Button variant="outline" className="w-full h-10 rounded-xl text-xs font-bold transition-all duration-300 border-slate-200/80 bg-slate-50/50 hover:bg-slate-100 text-slate-700 dark:text-slate-300 shadow-3xs cursor-pointer">
                {lang.trackBtn}
              </Button>
            </Link>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}
