import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { retryAsync } from "@/lib/retry";
import { deleteProblem, deleteProblems } from "./actions";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import BulkDeleteControls, { BULK_DELETE_FORM_ID } from "./BulkDeleteControls";

type AdminProblemsPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
    search?: string; // 🌟 新增 search 参数
  }>;
};

// Problem 后台管理页面
export default async function AdminProblemsPage({
  searchParams,
}: AdminProblemsPageProps) {
  const { success, error, search } = await searchParams;

  const trimmedSearch = search?.trim();

  // 🌟 支持根据标题、公司、分类、难度或 ID 进行多字段搜索
  const problemsResult = await retryAsync(
    () => prisma.problem.findMany({
      where: trimmedSearch
        ? {
            OR: [
              { title: { contains: trimmedSearch, mode: "insensitive" } },
              { company: { contains: trimmedSearch, mode: "insensitive" } },
              { category: { contains: trimmedSearch, mode: "insensitive" } },
              { difficulty: { contains: trimmedSearch, mode: "insensitive" } },
              ...(!isNaN(Number(trimmedSearch))
                ? [{ id: Number(trimmedSearch) }]
                : []),
            ],
          }
        : undefined,
      orderBy: { id: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        company: true,
        difficulty: true,
        category: true,
        isFree: true,
        stage: true,
      },
    }),
    { attempts: 3, delayMs: 400 },
  ).catch((queryError: unknown) => {
    console.error("Unable to load the admin problem list", queryError);
    return null;
  });
  const databaseUnavailable = problemsResult === null;
  const problems = problemsResult ?? [];

  return (
    <main className="py-10 sm:py-12">
      {/* 页面内容容器 */}
      <div className="w-full px-5 sm:px-6 lg:px-8">

        {/* 页面顶部区域 */}
        <section className="flex flex-wrap items-center justify-between gap-6">

          {/* 标题区域 */}
          <div>
            {/* 页面标题 */}
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              Problems
            </h1>

            {/* 数据数量 */}
            <p className="mt-2 text-gray-500">
              {databaseUnavailable ? "Problem data is temporarily unavailable" : `${problems.length} problems in database`}
              {!databaseUnavailable && trimmedSearch && (
                <span className="ml-2 font-medium text-blue-600">
                  (匹配到 {problems.length} 条结果)
                </span>
              )}
            </p>
          </div>

          {/* 新增题目 */}
          <div className="flex items-center gap-3">
            <Link href="/admin/problems/new-oa" className="rounded-xl border border-blue-200 bg-white px-5 py-3 font-medium text-blue-700 transition hover:bg-blue-50">
              Add OA Problem
            </Link>
            <Link
              href="/admin/problems/new"
              className="rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
            >
              Add VO Problem
            </Link>
          </div>

        </section>

        {/* 🌟 搜索栏区域 */}
        <section className="mt-8">
          <form method="GET" className="flex gap-3">
            <input
              type="text"
              name="search"
              defaultValue={search || ""}
              placeholder="Search problems by title, company, category, difficulty or ID..."
              className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Search
            </button>
            {search && (
              <Link
                href="/admin/problems"
                className="flex items-center rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                Clear
              </Link>
            )}
          </form>
        </section>

        {/* 创建成功提示 */}
        {success === "created" && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-green-700">
            Problem created successfully.
          </div>
        )}

        {/* 更新成功提示 */}
        {success === "updated" && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-green-700">
            Problem updated successfully.
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
            Something went wrong. Please try again.
          </div>
        )}

        {/* Problem 数据表 */}
        {databaseUnavailable && (
          <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-950">
            <p className="font-semibold">The database did not respond in time.</p>
            <p className="mt-1 text-sm text-amber-800">
              The management page is still available, but the problem list cannot be shown until the connection recovers.
            </p>
            <Link
              href={trimmedSearch ? `/admin/problems?search=${encodeURIComponent(trimmedSearch)}` : "/admin/problems"}
              className="mt-3 inline-flex rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              Try loading again
            </Link>
          </div>
        )}

        {!databaseUnavailable && <BulkDeleteControls action={deleteProblems} total={problems.length} />}

        {!databaseUnavailable && <section className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">

          {/* 表格 */}
          <table className="min-w-[1050px] w-full text-left">

            {/* 表头 */}
            <thead className="bg-gray-50 text-sm text-gray-500">
              <tr>
                <th className="w-12 px-4 py-4">Select</th>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Company</th>
                <th className="px-6 py-4">Difficulty</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Access</th>
                <th className="px-6 py-4">Stage</th>
                <th className="min-w-[160px] px-4 py-4">Actions</th>
              </tr>
            </thead>

            {/* 表格内容 */}
            <tbody className="divide-y divide-gray-200">
              {problems.length > 0 ? (
                problems.map((problem) => (
                  <tr
                    key={problem.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-4 py-5">
                      <input
                        type="checkbox"
                        name="problemIds"
                        value={problem.id}
                        form={BULK_DELETE_FORM_ID}
                        aria-label={`Select ${problem.title}`}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600"
                      />
                    </td>
                    {/* ID */}
                    <td className="px-6 py-5 text-gray-500">
                      {problem.id}
                    </td>

                    {/* Title */}
                    <td className="max-w-sm px-6 py-5">
                      <p className="font-medium text-gray-900">
                        {problem.title}
                      </p>
                      <p className="mt-1 truncate text-sm text-gray-500">
                        /problem/{problem.slug}
                      </p>
                    </td>

                    {/* Company */}
                    <td className="px-6 py-5 text-gray-600">
                      {problem.company}
                    </td>

                    {/* Difficulty */}
                    <td className="px-6 py-5 text-gray-600">
                      {problem.difficulty}
                    </td>

                    {/* Category */}
                    <td className="px-6 py-5 text-gray-600">
                      {problem.category}
                    </td>

                    {/* Access */}
                    <td className="px-6 py-5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${problem.isFree ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                        {problem.isFree ? "Free" : "Paid"}
                      </span>
                    </td>

                    {/* Stage */}
                    <td className="px-6 py-5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${problem.stage === "OA" ? "border-sky-200 bg-sky-50 text-sky-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
                        {problem.stage === "OA" ? "OA" : "VO"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap px-4 py-5">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/problem/${problem.slug}`}
                          target="_blank"
                          className="font-medium text-gray-500 transition hover:text-gray-900"
                        >
                          View
                        </Link>

                        <Link
                          href={`/admin/problems/${problem.id}/edit`}
                          className="font-medium text-blue-600 transition hover:text-blue-800"
                        >
                          Edit
                        </Link>

                        <ConfirmDeleteButton
                          action={deleteProblem.bind(
                            null,
                            problem.id
                          )}
                          itemName={problem.title}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-16 text-center"
                  >
                    <p className="font-medium text-gray-900">
                      {search ? "No problems matched your search." : "No problems yet."}
                    </p>
                    {search ? (
                      <Link
                        href="/admin/problems"
                        className="mt-4 inline-block font-medium text-blue-600 hover:text-blue-800"
                      >
                        Clear search filter →
                      </Link>
                    ) : (
                      <Link
                        href="/admin/problems/new"
                        className="mt-4 inline-block font-medium text-blue-600 hover:text-blue-800"
                      >
                        Add Problem →
                      </Link>
                    )}
                  </td>
                </tr>
              )}
            </tbody>

          </table>

        </section>}

      </div>
    </main>
  );
}
