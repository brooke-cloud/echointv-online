// components/ProblemList.tsx

"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/use-language";

const PAGE_SIZE = 16;

interface Problem {
  id: number;
  slug: string;
  title: string;
  company: string;
  role?: string;
  difficulty: string;
  category: string;
  description: string;
  topics?: string[];
  stage?: string;
  isFree?: boolean;
}

export default function ProblemList({
  problems,
  paywallEnabled = true,
}: {
  problems: Problem[];
  paywallEnabled?: boolean;
}) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedStage, setSelectedStage] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  // 1. 公司列表去重
  const companies = useMemo(() => {
    const set = new Set<string>();
    problems.forEach((p) => {
      if (p.company) set.add(p.company.trim());
    });
    return ["All", ...Array.from(set)];
  }, [problems]);

  const difficulties = ["All", "Easy", "Medium", "Hard"];
  const stages = ["All", "OA (线上测评/笔试)", "VO (技术轮面/Onsite)"];

  // 🌟 3. 精准判定 OA / VO（严格以数据库 stage 为准，绝不再误伤 board/load/loan 等英文单词）
  const isProblemOA = (prob: Problem) => {
    const st = (prob.stage || "").trim().toUpperCase();
    if (st === "OA") return true;
    if (st === "VO") return false;

    // 只有在未显式设置 stage 时，才使用独立单词正则边界匹配 (\bOA\b)
    return /\bOA\b/i.test(prob.title || "");
  };

  // 综合过滤逻辑
  const filteredProblems = useMemo(() => {
    return problems.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);

      const matchCompany =
        selectedCompany === "All" ||
        p.company.toLowerCase() === selectedCompany.toLowerCase();

      const matchDifficulty =
        selectedDifficulty === "All" ||
        p.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();

      const isOA = isProblemOA(p);
      const isFilterAll = selectedStage === "All" || !selectedStage;
      const isFilterOA = selectedStage.toUpperCase().includes("OA");
      const isFilterVO = selectedStage.toUpperCase().includes("VO");

      const matchStage =
        isFilterAll ||
        (isFilterOA && isOA) ||
        (isFilterVO && !isOA);

      return matchSearch && matchCompany && matchDifficulty && matchStage;
    });
  }, [problems, searchQuery, selectedCompany, selectedDifficulty, selectedStage]);

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE));
  const activePage = Math.min(currentPage, totalPages);
  const pageStart = (activePage - 1) * PAGE_SIZE;
  const paginatedProblems = filteredProblems.slice(pageStart, pageStart + PAGE_SIZE);
  const visiblePages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (page) => page === 1 || page === totalPages || Math.abs(page - activePage) <= 1,
  );

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCompany("All");
    setSelectedDifficulty("All");
    setSelectedStage("All");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCompany !== "All" ||
    selectedDifficulty !== "All" ||
    selectedStage !== "All";

  return (
    <div className="space-y-6">
      {/* 搜索框 */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
          placeholder={zh ? "搜索题目..." : "Search problems..."}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-gray-900 bg-white shadow-sm"
        />
      </div>

      {/* 1. Company 筛选 */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-gray-700 uppercase tracking-wider">{zh ? "公司" : "Company"}</div>
        <div className="flex flex-wrap gap-2">
          {companies.map((comp) => (
            <button
              key={comp}
              onClick={() => { setSelectedCompany(comp); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedCompany.toLowerCase() === comp.toLowerCase()
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {comp === "All" && zh ? "全部" : comp}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Difficulty 难度筛选 */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-gray-700 uppercase tracking-wider">{zh ? "难度" : "Difficulty"}</div>
        <div className="flex flex-wrap gap-2">
          {difficulties.map((diff) => (
            <button
              key={diff}
              onClick={() => { setSelectedDifficulty(diff); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedDifficulty.toLowerCase() === diff.toLowerCase()
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {zh ? ({ All: "全部", Easy: "简单", Medium: "中等", Hard: "困难" } as Record<string, string>)[diff] || diff : diff}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Stage 考核形式筛选 */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-gray-700 uppercase tracking-wider">
          {zh ? "考核形式" : "Stage"}
        </div>
        <div className="flex flex-wrap gap-2">
          {stages.map((st) => (
            <button
              key={st}
              onClick={() => { setSelectedStage(st); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedStage === st
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {st === "All" && zh ? "全部" : st}
            </button>
          ))}
        </div>
      </div>

      {/* 底部统计栏与清除按钮 */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <span className="text-xs sm:text-sm text-gray-500 font-medium">
          {filteredProblems.length} {zh ? "道题目" : "problems found"}
          {filteredProblems.length > 0 && (
            <span className="ml-2 text-gray-400">
              · {zh ? "显示" : "Showing"} {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredProblems.length)}
            </span>
          )}
        </span>
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="text-xs text-blue-600 font-semibold hover:underline"
          >
            {zh ? "清除筛选" : "Clear Filters"}
          </button>
        )}
      </div>

      {/* 题目卡片网格 */}
      <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {paginatedProblems.map((problem) => {
          const isOA = isProblemOA(problem);

          const originalIndex = problems.findIndex((p) => p.id === problem.id);
          const isFree = !paywallEnabled ||
            (typeof problem.isFree === "boolean"
              ? problem.isFree
              : originalIndex !== -1
              ? originalIndex < 6
              : true);

          return (
            <Link
              key={problem.id}
              href={`/problem/${problem.slug}`}
              className="group bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between min-h-[250px] cursor-pointer"
            >
              <div>
                {/* 顶部：公司名 + [免费/付费 徽章] + [OA/VO 徽章] + [难度 Badge] */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-blue-600 tracking-tight">
                    {problem.company}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* 免费 / 付费 徽章 */}
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        isFree
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                          : "bg-amber-50 text-amber-800 border border-amber-200/80"
                      }`}
                    >
                      {isFree ? (zh ? "免费" : "Free") : (zh ? "付费" : "Paid")}
                    </span>

                    {/* 🌟 精准的 OA / VO 徽章 */}
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        isOA
                          ? "bg-purple-50 text-purple-700 border border-purple-200/80"
                          : "bg-sky-50 text-sky-700 border border-sky-200/80"
                      }`}
                    >
                      {isOA ? "OA" : "VO"}
                    </span>

                    {/* 难度 Badge */}
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        problem.difficulty?.toUpperCase() === "EASY"
                          ? "bg-green-50 text-green-700 border border-green-200/80"
                          : problem.difficulty?.toUpperCase() === "MEDIUM"
                          ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                          : "bg-rose-50 text-rose-700 border border-rose-200/80"
                      }`}
                    >
                      {zh ? ({ Easy: "简单", Medium: "中等", Hard: "困难" } as Record<string, string>)[problem.difficulty] || problem.difficulty : problem.difficulty}
                    </span>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mt-4 leading-snug group-hover:text-blue-600 transition-colors">
                  {problem.title}
                </h3>
                <p className="text-xs font-semibold text-gray-400 mt-1.5">
                  {problem.category.split(/[,，/]/)[0].replace(/\(.*?\)/g, "").trim()}
                </p>
                <p className="text-sm text-gray-600 mt-3.5 line-clamp-3 leading-relaxed">
                  {problem.description}
                </p>
              </div>

              {/* 底部考点标签 */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400 font-medium">
                <span className="truncate">
                  {Array.isArray(problem.topics) && problem.topics.length > 0
                    ? problem.topics.join(" · ")
                    : problem.category}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {totalPages > 1 && (
        <nav aria-label={zh ? "题目列表分页" : "Problem list pagination"} className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={activePage === 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-blue-300 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {zh ? "上一页" : "Previous"}
          </button>

          {visiblePages.map((page, index) => {
            const previousPage = visiblePages[index - 1];
            return (
              <span key={page} className="contents">
                {previousPage && page - previousPage > 1 && (
                  <span aria-hidden="true" className="px-1 text-gray-400">…</span>
                )}
                <button
                  type="button"
                  aria-current={page === activePage ? "page" : undefined}
                  onClick={() => setCurrentPage(page)}
                  className={`min-w-10 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                    page === activePage
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600"
                  }`}
                >
                  {page}
                </button>
              </span>
            );
          })}

          <button
            type="button"
            disabled={activePage === totalPages}
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-blue-300 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {zh ? "下一页" : "Next"}
          </button>
        </nav>
      )}
    </div>
  );
}
