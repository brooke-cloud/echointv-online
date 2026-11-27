"use client";

import { useLanguage } from "@/lib/use-language";

export default function LocalizedText({ en, zh }: { en: string; zh: string }) {
  const { language } = useLanguage();
  return <>{language === "zh" ? zh : en}</>;
}
