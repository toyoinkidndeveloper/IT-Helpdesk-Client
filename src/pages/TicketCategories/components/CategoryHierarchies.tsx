import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export interface HierarchyItem {
  id?: number;
  name: string;
  description: string;
  children: HierarchyItem[];
}

interface Props {
  hierarchies: HierarchyItem[];
  onChange: (hierarchies: HierarchyItem[]) => void;
}

const hierarchyTranslations = {
  en: {
    title: "Sub Categories",
    subtitle: "Manage nested sub-categories dynamically",
    addSubCategory: "Add Sub Category",
    level: "Level",
    subCategoryName: "Sub Category Name",
    placeholder: "e.g. Printer / Monitor",
    addSubCategoryLevel: "Add Sub-Category (Level {level})",
    emptyState:
      "No sub categories added. Click the button above to start building the hierarchy.",
  },
  id: {
    title: "Sub Kategori",
    subtitle: "Kelola sub-kategori bertingkat secara dinamis",
    addSubCategory: "Tambah Sub Kategori",
    level: "Level",
    subCategoryName: "Nama Sub Kategori",
    placeholder: "cth. Printer / Monitor",
    addSubCategoryLevel: "Tambah Sub-Kategori (Level {level})",
    emptyState:
      "Belum ada sub kategori. Klik tombol di atas untuk mulai menyusun hierarki.",
  },
  ja: {
    title: "サブカテゴリ",
    subtitle: "階層構造のサブカテゴリを動的に管理します",
    addSubCategory: "サブカテゴリを追加",
    level: "レベル",
    subCategoryName: "サブカテゴリ名",
    placeholder: "例：プリンター / モニター",
    addSubCategoryLevel: "サブカテゴリを追加（レベル {level}）",
    emptyState:
      "サブカテゴリがまだありません。上のボタンをクリックして階層を作成してください。",
  },
};

const CategoryHierarchies: React.FC<Props> = ({ hierarchies, onChange }) => {
  const { language } = useLanguage();
  const currentLang = (language || "id") as "en" | "id" | "ja";
  const t = hierarchyTranslations[currentLang] || hierarchyTranslations.en;

  const handleAddTopLevel = () => {
    onChange([...hierarchies, { name: "", description: "", children: [] }]);
  };

  const updateItem = (
    path: number[],
    field: keyof HierarchyItem,
    value: any
  ) => {
    const newHierarchies = JSON.parse(JSON.stringify(hierarchies));
    let current = newHierarchies;
    for (let i = 0; i < path.length - 1; i++) {
      current = current[path[i]].children;
    }
    current[path[path.length - 1]][field] = value;
    onChange(newHierarchies);
  };

  const addChild = (path: number[]) => {
    const newHierarchies = JSON.parse(JSON.stringify(hierarchies));
    let current = newHierarchies;
    for (let i = 0; i < path.length; i++) {
      if (i === path.length - 1) {
        if (!current[path[i]].children) current[path[i]].children = [];
        current[path[i]].children.push({
          name: "",
          description: "",
          children: [],
        });
      } else {
        current = current[path[i]].children;
      }
    }
    onChange(newHierarchies);
  };

  const removeItem = (path: number[]) => {
    const newHierarchies = JSON.parse(JSON.stringify(hierarchies));
    if (path.length === 1) {
      newHierarchies.splice(path[0], 1);
    } else {
      let current = newHierarchies;
      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]].children;
      }
      current.splice(path[path.length - 1], 1);
    }
    onChange(newHierarchies);
  };

  const renderNode = (node: HierarchyItem, path: number[], level: number) => {
    return (
      <div key={path.join("-")} className="mt-4">
        <div className="flex gap-4 items-start p-4 border border-slate-200/90 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 relative group shadow-2xs">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold px-2.5 py-0.5 rounded-md text-xs">
                {t.level} {level}
              </span>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.subCategoryName}
              </Label>
            </div>
            <Input
              value={node.name}
              onChange={(e) => updateItem(path, "name", e.target.value)}
              placeholder={t.placeholder}
              className="h-9 rounded-lg bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
            />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 mt-7 cursor-pointer"
            onClick={() => removeItem(path)}
          >
            <Trash className="w-4 h-4" />
          </Button>
        </div>

        <div className="pl-6 border-l-2 border-blue-200/70 dark:border-blue-900/50 ml-6 mt-2">
          {node.children &&
            node.children.map((child, index) =>
              renderNode(child, [...path, index], level + 1)
            )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 rounded-lg text-xs font-semibold cursor-pointer"
            onClick={() => addChild(path)}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            {t.addSubCategoryLevel.replace("{level}", String(level + 1))}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.subtitle}
          </p>
        </div>

        <Button
          type="button"
          onClick={handleAddTopLevel}
          style={{ color: "#ffffff" }}
          className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-2xs cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          {t.addSubCategory}
        </Button>
      </div>

      <div className="space-y-2">
        {hierarchies.map((item, index) => renderNode(item, [index], 1))}

        {hierarchies.length === 0 && (
          <div className="text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 dark:text-slate-500">
            {t.emptyState}
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryHierarchies;