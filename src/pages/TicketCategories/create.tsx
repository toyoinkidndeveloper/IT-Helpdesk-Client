import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { notify } from "@/lib/toast";
import { createTicketCategory } from "@/services/api/ticketCategories";
import CategoryHierarchies from "./components/CategoryHierarchies";
import { useLanguage } from "@/context/LanguageContext";
import { getTranslation } from "@/translations";

const createCategoryFallback = {
  en: {
    pageTitle: "Create Category",
    cardTitle: "Add New Ticket Category",
    categoryName: "Category Name",
    categoryNamePlaceholder: "e.g. Hardware",
    descriptionOptional: "Description (Optional)",
    descriptionPlaceholder: "Category description",
    cancel: "Cancel",
    saveCategory: "Save Category",
    saving: "Saving...",
    createdSuccess: "Category created successfully",
    createFailed: "Failed to create category",
  },
  id: {
    pageTitle: "Tambah Kategori",
    cardTitle: "Tambah Kategori Tiket Baru",
    categoryName: "Nama Kategori",
    categoryNamePlaceholder: "cth. Perangkat Keras (Hardware)",
    descriptionOptional: "Deskripsi (Opsional)",
    descriptionPlaceholder: "Deskripsi kategori",
    cancel: "Batal",
    saveCategory: "Simpan Kategori",
    saving: "Menyimpan...",
    createdSuccess: "Kategori berhasil dibuat",
    createFailed: "Gagal membuat kategori",
  },
  ja: {
    pageTitle: "カテゴリー作成",
    cardTitle: "新規チケットカテゴリーを追加",
    categoryName: "カテゴリー名",
    categoryNamePlaceholder: "例：ハードウェア",
    descriptionOptional: "説明（任意）",
    descriptionPlaceholder: "カテゴリーの説明を入力",
    cancel: "キャンセル",
    saveCategory: "カテゴリーを保存",
    saving: "保存中...",
    createdSuccess: "カテゴリーが正常に作成されました",
    createFailed: "カテゴリーの作成に失敗しました",
  },
};

export default function CreateTicketCategory() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "en" | "id" | "ja";
  const fb =
    createCategoryFallback[currentLang] || createCategoryFallback.en;

  const tr = (key: string, fallback: string) => {
    const val = getTranslation(currentLang, key);
    return !val || val === key ? fallback : val;
  };

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [hierarchies, setHierarchies] = useState<any[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createTicketCategory({
        name: formData.name,
        description: formData.description,
        hierarchies: hierarchies,
      });
      notify.success(tr("ticketCategories.createdSuccess", fb.createdSuccess));
      navigate("/ticket-categories");
    } catch (err: any) {
      notify.error(
        err.message || tr("ticketCategories.createFailed", fb.createFailed)
      );
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = tr("ticketCategories.createTitle", fb.pageTitle);

  return (
    <Layout
      title={pageTitle}
      items={[
        { label: tr("common.home", "Home"), href: "/dashboard" },
        {
          label: tr("ticketCategories.title", "Ticket Categories"),
          href: "/ticket-categories",
        },
        { label: pageTitle },
      ]}
    >
      <div className="container mx-auto px-4 py-6 max-w-3xl">
        <Card className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {tr("ticketCategories.createCardTitle", fb.cardTitle)}
            </CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {tr("ticketCategories.columns.name", fb.categoryName)}
                </Label>
                <Input
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder={fb.categoryNamePlaceholder}
                  className="h-10 rounded-lg bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 focus-visible:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {tr(
                    "ticketCategories.descriptionOptional",
                    fb.descriptionOptional
                  )}
                </Label>
                <Textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder={fb.descriptionPlaceholder}
                  className="rounded-lg bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 focus-visible:ring-blue-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <CategoryHierarchies
                  hierarchies={hierarchies}
                  onChange={setHierarchies}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate("/ticket-categories")}
                  className="h-9 px-4 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-blue-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  {tr("common.cancel", fb.cancel)}
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  style={{ color: "#ffffff" }}
                  className="h-9 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-xs shadow-xs cursor-pointer"
                >
                  {loading
                    ? tr("common.saving", fb.saving)
                    : tr("ticketCategories.saveButton", fb.saveCategory)}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}