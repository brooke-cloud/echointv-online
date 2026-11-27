// app/(public)/page.tsx

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { isDatabaseDisabled } from "@/lib/db-mode";
import type { Metadata } from "next";
import { problems as fallbackProblems } from "@/data/problems";
import { posts as fallbackPosts } from "@/data/posts";
import { retryAsync } from "@/lib/retry";
import HomeLanding from "@/components/HomeLanding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Echo INTV - 高效备战技术面试，拿下一线科技大厂 Offer",
  description: "专注收录 Google、Meta、Amazon 等顶尖大厂高频面试真题与解题复盘。",
};

export default async function HomePage() {
  const fallbackData = [
    fallbackProblems.length,
    fallbackPosts.length,
    [...new Set(fallbackProblems.map((problem) => problem.company))].map((company) => ({ company })),
    fallbackProblems.slice(0, 6),
    fallbackPosts.slice(0, 6).map((post, index) => ({ id: index + 1, ...post })),
  ] as const;

  const liveData = isDatabaseDisabled()
    ? null
    : await retryAsync(() => Promise.all([
          prisma.problem.count(),
          prisma.post.count(),
          prisma.problem.findMany({ select: { company: true }, distinct: ["company"] }),
          prisma.problem.findMany({ take: 6, orderBy: { id: "asc" } }),
          prisma.post.findMany({ take: 6, orderBy: { id: "asc" } }),
        ])).catch(() => null);
  const [totalProblems, totalPosts, distinctCompanies, freeProblems, freePosts] = liveData ?? fallbackData;
const companyList = distinctCompanies.map((c) => c.company).filter(Boolean);
const stats = [
  { value: `${totalProblems}`, label: "Interview Problems" },
  { value: `${totalPosts}`, label: "Interview Articles" },
  { value: `${companyList.length}`, label: "Companies Covered" },
];

  return (
    <HomeLanding
      totalProblems={totalProblems}
      totalPosts={totalPosts}
      companyCount={companyList.length}
      statsAvailable={Boolean(liveData)}
      questions={(liveData ? freeProblems : []).map((problem) => ({
        id: problem.id,
        slug: problem.slug || String(problem.id),
        title: problem.title,
        company: problem.company,
        difficulty: problem.difficulty,
        category: problem.category,
        description: problem.description,
      }))}
      experiences={(liveData ? freePosts : []).map((post) => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        company: "company" in post ? post.company : undefined,
        category: post.category,
        description: post.description,
        date: post.date,
      }))}
    />
  );

  void (
    <main className="min-h-screen bg-white">
      {/* 🌟 1. Hero 视觉区与核心数据横幅 */}
      <section className="mx-auto w-full space-y-8 px-4 pb-12 pt-20 text-center sm:px-6 lg:px-10 2xl:px-14">
        <div>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold border border-blue-100 shadow-sm">
            ✨ 2026 北美与全球科技大厂面试真题库
          </span>
        </div>

        <div className="space-y-3">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-gray-900 tracking-tight leading-tight">
            高效备战技术面试 <br />
            <span className="text-blue-600">拿下一线科技大厂 Offer</span>
          </h1>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed pt-2">
            专注收录 Google、Meta、Amazon、TikTok 等顶尖大厂高频面试真题与解题复盘，告别题海战术，掌握核心解题策略。
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/problem"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base shadow-md transition"
          >
            <span>&lt;/&gt;</span>
            <span>立即开始刷题 ({totalProblems > 0 ? `${totalProblems}道真题` : "6道真题"})</span>
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 font-semibold text-sm sm:text-base border border-gray-200 shadow-sm transition"
          >
            <span>📖</span>
            <span>阅读大厂面经</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 pt-4 text-xs sm:text-sm text-gray-500">
          <div><span className="text-emerald-500 font-bold">✓</span> 真实大厂考点还原</div>
          <div><span className="text-emerald-500 font-bold">✓</span> 代码语法高亮与复杂度分析</div>
          <div><span className="text-emerald-500 font-bold">✓</span> 1 对 1 定制辅导支持</div>
        </div>

        {/* 🏢 热门大厂 Companies 标签栏 */}
        <div className="pt-4 flex flex-col items-center justify-center gap-3">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            COMPANIES · 收录目标名企高频考题
          </span>
          <div className="mx-auto flex w-full flex-wrap items-center justify-center gap-2">
            {companyList.map((company) => (
              <Link
                key={company}
                href="/problem"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-600 border border-gray-200/80 text-xs font-semibold shadow-sm transition hover:border-blue-200 hover:shadow"
              >
                <span>🏢</span>
                <span>{company}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* 📊 核心数据统计横幅 */}
        <div className="mx-auto w-full pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stats.map((stat, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-8 border border-gray-200/80 shadow-sm text-center space-y-2">
                <div className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">{stat.value}</div>
                <div className="text-sm font-medium text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 🌟 2. WHY ECHOINTV 核心特性 */}
      <section className="py-20 bg-gray-50/60 border-t border-gray-100">
        <div className="mx-auto w-full space-y-4 px-4 text-center sm:px-6 lg:px-10 2xl:px-14">
          <span className="text-xs font-bold tracking-widest text-blue-600 uppercase">
            WHY ECHOINTV 为什么选择 ECHOINTV
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900">
            一站式搞定技术面试全流程
          </h2>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            把精力集中在真正考察的核心技能上，拒绝无效搜索与低效盲目刷题。
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-10 text-left">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-3 flex flex-col justify-between">
              <div>
                <div className="text-2xl">🎯</div>
                <h3 className="text-lg font-bold text-gray-900 mt-3">精准大厂高频题</h3>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  按公司归类真题，掌握出题趋势与核心考查偏好。
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-3 flex flex-col justify-between">
              <div>
                <div className="text-2xl">⚡</div>
                <h3 className="text-lg font-bold text-gray-900 mt-3">深度思路与代码复盘</h3>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  详解从暴力解到最优解的思维推导与时间空间复杂度。
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-3 flex flex-col justify-between">
              <div>
                <div className="text-2xl">📑</div>
                <h3 className="text-lg font-bold text-gray-900 mt-3">个性化做题进度追踪</h3>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  一键打卡已掌握题目，建立个人收藏夹，量化学练进度。
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-3 flex flex-col justify-between hover:border-blue-300 transition">
              <div>
                <div className="text-2xl">✨</div>
                <h3 className="text-lg font-bold text-gray-900 mt-3">1对1大厂导师辅导</h3>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  北美一线大厂工程师提供 1v1 Mock、简历精修与深度复盘。
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100">
                <Link href="/community" className="text-xs font-semibold text-blue-600 hover:underline">
                  了解导师服务 →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 🌟 3. Free Interview Problems (固定展示前 6 道经典题目) */}
      <section className="py-16 bg-white border-t border-gray-100">
        <div className="mx-auto w-full space-y-8 px-4 sm:px-6 lg:px-10 2xl:px-14">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Free Interview Problems
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Practice coding and technical interview questions.
              </p>
            </div>
            <Link
              href="/blog"
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200/90 text-xs sm:text-sm font-bold text-gray-700 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 shadow-2xs transition-all duration-200"
            >
              <span>View All Articles</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
            {freeProblems.map((p, index) => {
              const isOA =
                ("stage" in p && typeof p.stage === "string" && p.stage.toUpperCase() === "OA") ||
                p.title.toUpperCase().includes("OA") ||
                p.category.toUpperCase().includes("OA");

              // 首页展示的这 6 道题全部为 Free
              const isFree = index < 6;

              return (
                <Link
                  key={p.id}
                  href={`/problem/${p.slug}`}
                  className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-50 text-blue-600">
                        {p.company}
                      </span>

                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          isFree
                            ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                            : "bg-amber-100 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {isFree ? "Free" : "Paid"}
                      </span>

                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isOA
                            ? "bg-purple-100 text-purple-700 border border-purple-200"
                            : "bg-sky-100 text-sky-700 border border-sky-200"
                        }`}
                      >
                        {isOA ? "OA" : "VO"}
                      </span>

                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-gray-100 text-gray-600">
                        {p.difficulty}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900">{p.title}</h3>
                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">{p.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400 font-medium">{p.category}</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 🌟 4. Free Articles (固定展示前 6 篇经典文章) */}
      <section className="py-16 bg-gray-50/50 border-t border-gray-100">
        <div className="mx-auto w-full space-y-8 px-4 sm:px-6 lg:px-10 2xl:px-14">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Learn</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">
                Free Articles
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Interview experiences, guides, and software engineering advice.
              </p>
            </div>
            <Link
              href="/blog"
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200/90 text-xs sm:text-sm font-bold text-gray-700 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 shadow-2xs transition-all duration-200"
            >
              <span>View All Articles</span>
            </Link>
          </div>

          <div className="space-y-4">
            {freePosts.map((post, index) => {
              const isFree = index < 6;

              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="block bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-600">{post.category}</span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        isFree
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : "bg-amber-100 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {isFree ? "Free" : "Paid"}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900">{post.title}</h3>
                  {post.description && <p className="text-sm text-gray-500 line-clamp-2">{post.description}</p>}
                  <div className="text-xs text-gray-400 pt-2">{post.date} · {post.readingTime}</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
