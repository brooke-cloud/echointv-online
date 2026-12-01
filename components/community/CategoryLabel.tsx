"use client";

import { COMMUNITY_CATEGORY_LABELS, type CommunityCategoryId } from "@/lib/community-categories";
import { useLanguage } from "@/lib/use-language";

export function CategoryLabel({ category }: { category: CommunityCategoryId }) {
  const { language } = useLanguage();
  return <>{COMMUNITY_CATEGORY_LABELS[category][language]}</>;
}

export function CommunityText({ en, zh }: { en: string; zh: string }) {
  const { language } = useLanguage();
  return <>{language === "zh" ? zh : en}</>;
}
