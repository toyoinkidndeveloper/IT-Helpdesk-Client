import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { notify } from "@/lib/toast";
import {
  updateTicketCategory,
  getTicketCategoryByID,
} from "@/services/api/ticketCategories";
import CategoryHierarchies from "./components/CategoryHierarchies";
import { useLanguage } from "@/context/LanguageContext";
import { getTranslation } from "@/translations";

const updateCategoryFallback = {
  en: {
    pageTitle: "Update Category",
    cardTitle: "Update Ticket Category",
    categoryName: "Category Name",
    descriptionOptional: "Description (Optional)",
    cancel: "Cancel",
    updateCategory: "Update Category",
    saving: "Saving...",
    loadFailed: "Failed to load category data",
    updatedSuccess: "Category updated successfully",
    updateFailed: "Failed to update category",
  },
  id: {
    pageTitle: "Perbarui Kategori",
    cardTitle: "Perbarui Kategori Tiket",
    categoryName: "Nama Kategori",
    descriptionOptional: "Deskripsi (Opsional)",
    cancel: "Batal",
    updateCategory: "Perbarui Kategori",
    saving: "Menyimpan...",
    loadFailed: "Gagal memuat data kategori",
    updatedSuccess: "Kategori berhasil diperbarui",
    updateFailed: "Gagal memperbarui kategori",
  },
  ja: {
    pageTitle: "カテゴリを更新",
    cardTitle: "チケットカテゴリの更新",
    categoryName: "カテゴリ名",
    descriptionOptional: "説明（任意）",
    cancel: "キャンセル",
    updateCategory: "カテゴリを更新",
    saving: "保存中...",
    loadFailed: "カテゴリデータの読み込みに失敗しました",
    updatedSuccess: "カテゴリが正常に更新されました",
    updateFailed: "カテゴリの更新に失敗しました",
  },
};

export default function UpdateTicketCategory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "en" | "id" | "ja";
  const fb = updateCategoryFallback[currentLang] || updateCategoryFallback.en;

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

  useEffect(() => {
    const init = async () => {
      try {
        const categoryData = await getTicketCategoryByID(id as string);
        if (!categoryData || typeof categoryData !== "object") {
          throw new Error("Invalid category data received");
        }
        setFormData({
          name: categoryData.name || "",
          description: categoryData.description || "",
        });
        if (categoryData.children) {
          const mapChildren = (children: any[]): any[] =>
            children.map((c: any) => ({
              id: c.id,
              name: c.name,
              description: c.description || "",
              children: c.children ? mapChildren(c.children) : [],
            }));
          setHierarchies(mapChildren(categoryData.children));
        }
      } catch (err) {
        console.error(err);
        notify.error(tr("ticketCategories.loadFailed", fb.loadFailed));
      }
    };
    if (id) init();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateTicketCategory(id as string, {
        name: formData.name,
        description: formData.description,
        hierarchies: hierarchies,
      });
      notify.success(tr("ticketCategories.updatedSuccess", fb.updatedSuccess));
      navigate("/ticket-categories");
    } catch (err: any) {
      notify.error(
        err.message || tr("ticketCategories.updateFailed", fb.updateFailed)
      );
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = tr("ticketCategories.updateTitle", fb.pageTitle);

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
              {tr("ticketCategories.updateCardTitle", fb.cardTitle)}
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
                    : tr("ticketCategories.updateButton", fb.updateCategory)}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}