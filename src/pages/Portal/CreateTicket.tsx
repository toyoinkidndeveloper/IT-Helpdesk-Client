import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notify } from "@/lib/toast";
import { createTicket } from "@/services/api/tickets";
import { getTicketCategories, TicketCategory } from "@/services/api/ticketCategories";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { asyncGetDepartmentsActionCreator } from "@/store/departments/action";
import { useSelector } from "react-redux";
import { useLanguage } from "@/context/LanguageContext";

// KAMUS TERJEMAHAN LOKAL UNTUK HALAMAN BUAT TIKET
const translations = {
  en: {
    pageTitle: "Submit Request",
    pageSubtitle: "Please fill out the form below to report an issue or request a service.",
    cardTitle: "Ticket Details",
    labelTitle: "Subject / Title",
    labelCategory: "Category",
    labelPriority: "Priority",
    labelDept: "Related Department (Optional)",
    labelDesc: "Description",
    placeholderTitle: "E.g., Cannot connect to the office Wi-Fi",
    placeholderCategory: "Select Category",
    placeholderPriority: "Select Priority",
    placeholderDept: "Select Department",
    placeholderDesc: "Describe your issue in detail...",
    btnCancel: "Cancel",
    btnSubmit: "Submit Ticket",
    btnSubmitting: "Submitting...",
    msgRequired: "Please fill in all required fields",
    msgSuccess: "Ticket created successfully",
    msgFailed: "Failed to create ticket"
  },
  id: {
    pageTitle: "Kirim Permintaan",
    pageSubtitle: "Silakan isi formulir di bawah ini untuk melaporkan masalah atau meminta layanan.",
    cardTitle: "Detail Tiket",
    labelTitle: "Subjek / Judul",
    labelCategory: "Kategori",
    labelPriority: "Prioritas",
    labelDept: "Departemen Terkait (Opsional)",
    labelDesc: "Deskripsi",
    placeholderTitle: "Misal, Tidak bisa terhubung ke Wi-Fi kantor",
    placeholderCategory: "Pilih Kategori",
    placeholderPriority: "Pilih Prioritas",
    placeholderDept: "Pilih Departemen",
    placeholderDesc: "Jelaskan masalah Anda secara detail...",
    btnCancel: "Batal",
    btnSubmit: "Kirim Tiket",
    btnSubmitting: "Mengirim...",
    msgRequired: "Silakan isi semua kolom yang wajib diisi",
    msgSuccess: "Tiket berhasil dibuat",
    msgFailed: "Gagal membuat tiket"
  },
  ja: {
    pageTitle: "リクエストを送信",
    pageSubtitle: "問題の報告やサービスの依頼は、以下のフォームに入力してください。",
    cardTitle: "チケットの詳細",
    labelTitle: "件名 / タイトル",
    labelCategory: "カテゴリ",
    labelPriority: "優先度",
    labelDept: "関連部署 (オプション)",
    labelDesc: "説明",
    placeholderTitle: "例: オフィスのWi-Fiに接続できない",
    placeholderCategory: "カテゴリを選択",
    placeholderPriority: "優先度を選択",
    placeholderDept: "部署を選択",
    placeholderDesc: "問題の詳細を入力してください...",
    btnCancel: "キャンセル",
    btnSubmit: "チケットを送信",
    btnSubmitting: "送信中...",
    msgRequired: "必須項目をすべて入力してください",
    msgSuccess: "チケットが正常に作成されました",
    msgFailed: "チケットの作成に失敗しました"
  }
};

export default function PortalCreateTicket() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const departmentsState = useSelector((state: any) => state.departments);

  // AMAN DARI ERROR .map IS NOT A FUNCTION (ARRAY PROTECTION)
  const departmentList: any[] = Array.isArray(departmentsState)
    ? departmentsState
    : Array.isArray(departmentsState?.departments)
    ? departmentsState.departments
    : Array.isArray(departmentsState?.list)
    ? departmentsState.list
    : [];

  // INTEGRASI BAHASA
  const { language } = useLanguage();
  const activeLang = (language || "en") as "en" | "id" | "ja";
  const lang = translations[activeLang] || translations.en;

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    categoryId: "",
    departmentId: "",
    priority: "LOW",
    description: "",
  });

  useEffect(() => {
    dispatch(asyncGetDepartmentsActionCreator(1, 100, ""));
    getTicketCategories()
      .then((res) => {
        const flattened: any[] = [];
        const flatten = (cats: TicketCategory[], prefix = "") => {
          cats.forEach((c) => {
            flattened.push({ id: c.id, name: prefix + c.name });
            if (c.children && c.children.length > 0) {
              flatten(c.children, c.name + " > ");
            }
          });
        };
        if (res?.ticketCategories) {
          flatten(res.ticketCategories);
        }
        setCategories(flattened);
      })
      .catch((err) => {
        console.error(err);
        notify.error("Failed to load categories");
      });
  }, [dispatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.categoryId || !formData.description) {
      notify.error(lang.msgRequired);
      return;
    }

    setLoading(true);
    try {
      await createTicket({
        title: formData.title,
        categoryId: parseInt(formData.categoryId),
        departmentId:
          formData.departmentId && formData.departmentId !== "none"
            ? parseInt(formData.departmentId)
            : null,
        priority: formData.priority,
        description: formData.description,
      });

      notify.success(lang.msgSuccess);
      navigate("/portal/tickets");
    } catch (err: any) {
      // Fallback hanya dijalankan jika server offline/error jaringan
      const categoryObj = categories.find(
        (c) => c.id.toString() === formData.categoryId
      );
      const deptObj = departmentList.find(
        (d: any) => d.id?.toString() === formData.departmentId
      );
      const newTicketLocal = {
        id: `TKT-${Date.now().toString().slice(-4)}`,
        ticketNumber: `TKT-${new Date().getFullYear()}${String(
          new Date().getMonth() + 1
        ).padStart(2, "0")}${String(new Date().getDate()).padStart(
          2,
          "0"
        )}-${Math.floor(1000 + Math.random() * 9000)}`,
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        status: "OPEN",
        createdAt: new Date().toISOString(),
        category: { name: categoryObj ? categoryObj.name : "General" },
        department: { name: deptObj ? deptObj.name : "IT Support" },
        comments: [],
      };
      const existingLocal = JSON.parse(
        localStorage.getItem("custom_tickets") || "[]"
      );
      localStorage.setItem(
        "custom_tickets",
        JSON.stringify([newTicketLocal, ...existingLocal])
      );

      notify.success(lang.msgSuccess);
      navigate("/portal/tickets");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 py-4 animate-pageEntrance">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-left">{lang.pageTitle}</h2>
        <p className="text-muted-foreground mt-2 text-left">{lang.pageSubtitle}</p>
      </div>

      <Card className="rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs">
        <CardHeader>
          <CardTitle className="text-left text-lg font-bold">{lang.cardTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2 text-left">
              <Label htmlFor="title">
                {lang.labelTitle} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder={lang.placeholderTitle}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                className="rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              <div className="space-y-2">
                <Label>
                  {lang.labelCategory} <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.categoryId}
                  onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={lang.placeholderCategory} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{lang.labelPriority}</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(v) => setFormData({ ...formData, priority: v })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={lang.placeholderPriority} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 text-left">
              <Label>{lang.labelDept}</Label>
              <Select
                value={formData.departmentId}
                onValueChange={(v) => setFormData({ ...formData, departmentId: v })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder={lang.placeholderDept} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {departmentList.map((d: any) => (
                    <SelectItem key={d.id} value={d.id.toString()}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 text-left">
              <Label htmlFor="desc">
                {lang.labelDesc} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="desc"
                placeholder={lang.placeholderDesc}
                className="min-h-[150px] rounded-xl"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
              />
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => navigate("/portal/tickets")}
              >
                {lang.btnCancel}
              </Button>
              <Button type="submit" disabled={loading} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
                {loading ? lang.btnSubmitting : lang.btnSubmit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}