"use client";

import { COMMUNITY_CATEGORIES, COMMUNITY_CATEGORY_LABELS } from "@/lib/community-categories";
import { useLanguage } from "@/lib/use-language";

export function CategorySelect() {
  const { language } = useLanguage();
  return <label className="block text-sm font-semibold">{language === "zh" ? "分类" : "Category"}
    <select name="category" required defaultValue="" className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
      <option value="" disabled>{language === "zh" ? "请选择分类" : "Select a category"}</option>
      {COMMUNITY_CATEGORIES.map(category => <option key={category} value={category}>{COMMUNITY_CATEGORY_LABELS[category][language]}</option>)}
    </select>
  </label>;
}
