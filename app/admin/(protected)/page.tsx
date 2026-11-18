import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { retryAsync } from "@/lib/retry";
import { isPaywallEnabled } from "@/lib/site-settings";
import PaywallToggle from "@/components/admin/PaywallToggle";

// Admin Dashboard
export default async function AdminPage() {
  const dashboardData = await retryAsync(
    () => Promise.all([
      prisma.problem.count(),
      prisma.post.count(),
      prisma.problem.findMany({ select: { company: true }, distinct: ["company"] }),
      prisma.problem.findMany({ select: { category: true }, distinct: ["category"] }),
      prisma.problem.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, company: true, difficulty: true } }),
      prisma.post.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, category: true, date: true } }),
    ]),
    { attempts: 2, delayMs: 400 },
  ).catch((error: unknown) => {
    console.error("Unable to load admin dashboard data", error);
    return null;
  });
  const [problemCount, postCount, companies, categories, recentProblems, recentPosts] = dashboardData ?? [null, null, [], [], [], []];
  // The paywall setting has a secure default when its database read fails.
  const paywallEnabled = await isPaywallEnabled();

  return (
    <main className="py-12">
      {/* Dashboard 内容容器 */}
      <div className="mx-auto max-w-7xl px-6">
        {!dashboardData && (
          <div role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Database data is temporarily unavailable. Counts and recent content will appear after the connection recovers. Please refresh this page later.
          </div>
        )}

        {/* Dashboard 页面顶部 */}
        <section>
          {/* 页面标题 */}
          <h1 className="text-4xl font-bold text-gray-900">
            Dashboard
          </h1>

          {/* 页面说明 */}
          <p className="mt-3 text-gray-600">
            Overview of your Echo INTV content and database.
          </p>
        </section>


        {/* 数据统计卡片区域 */}
        <section className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">

          {/* Problem 总数 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            {/* 统计名称 */}
            <p className="text-sm font-medium text-gray-500">
              Total Problems
            </p>

            {/* 统计数字 */}
            <p className="mt-3 text-4xl font-bold text-gray-900">
              {problemCount ?? "?"}
            </p>

            {/* 管理入口 */}
            <Link
              href="/admin/problems"
              className="mt-5 inline-block text-sm font-medium text-blue-600 transition hover:text-blue-800"
            >
              Manage Problems →
            </Link>
          </div>


          {/* Blog 总数 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            {/* 统计名称 */}
            <p className="text-sm font-medium text-gray-500">
              Blog Posts
            </p>

            {/* 统计数字 */}
            <p className="mt-3 text-4xl font-bold text-gray-900">
              {postCount ?? "?"}
            </p>

            {/* 管理入口 */}
            <Link
              href="/admin/posts"
              className="mt-5 inline-block text-sm font-medium text-blue-600 transition hover:text-blue-800"
            >
              Manage Blog →
            </Link>
          </div>


          {/* Company 数量 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            {/* 统计名称 */}
            <p className="text-sm font-medium text-gray-500">
              Companies
            </p>

            {/* 统计数字 */}
            <p className="mt-3 text-4xl font-bold text-gray-900">
              {dashboardData ? companies.length : "?"}
            </p>

            {/* 统计说明 */}
            <p className="mt-5 text-sm text-gray-500">
              Unique companies in problem database
            </p>
          </div>


          {/* Category 数量 */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            {/* 统计名称 */}
            <p className="text-sm font-medium text-gray-500">
              Categories
            </p>

            {/* 统计数字 */}
            <p className="mt-3 text-4xl font-bold text-gray-900">
              {dashboardData ? categories.length : "?"}
            </p>

            {/* 统计说明 */}
            <p className="mt-5 text-sm text-gray-500">
              Unique problem categories
            </p>
          </div>

        </section>

        <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Monetization</p>
            <h2 className="mt-1 text-xl font-bold text-gray-900">Paid content access</h2>
          </div>
          <PaywallToggle enabled={paywallEnabled} />
        </section>


        {/* 最近内容区域 */}
        <section className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-2">

          {/* 最近新增 Problem */}
          <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm">

            {/* 区域顶部 */}
            <div className="flex items-center justify-between">

              {/* 区域标题 */}
              <h2 className="text-2xl font-bold text-gray-900">
                Recent Problems
              </h2>

              {/* 查看全部 */}
              <Link
                href="/admin/problems"
                className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
              >
                View All
              </Link>

            </div>


            {/* 最近 Problem 列表 */}
            <div className="mt-6 divide-y divide-gray-200">

              {recentProblems.length > 0 ? (
                recentProblems.map((problem) => (
                  <div
                    key={problem.id}
                    className="flex items-center justify-between gap-6 py-4"
                  >
                    {/* Problem 信息 */}
                    <div>
                      {/* Problem 标题 */}
                      <p className="font-medium text-gray-900">
                        {problem.title}
                      </p>

                      {/* Company 和 Difficulty */}
                      <p className="mt-1 text-sm text-gray-500">
                        {problem.company} · {problem.difficulty}
                      </p>
                    </div>

                    {/* 编辑入口 */}
                    <Link
                      href={`/admin/problems/${problem.id}/edit`}
                      className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
                    >
                      Edit
                    </Link>
                  </div>
                ))
              ) : (
                <p className="py-8 text-gray-500">
                  {dashboardData ? "No problems yet." : "Recent problems are temporarily unavailable."}
                </p>
              )}

            </div>

          </div>


          {/* 最近 Blog */}
          <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm">

            {/* 区域顶部 */}
            <div className="flex items-center justify-between">

              {/* 区域标题 */}
              <h2 className="text-2xl font-bold text-gray-900">
                Recent Blog Posts
              </h2>

              {/* 查看全部 */}
              <Link
                href="/admin/posts"
                className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
              >
                View All
              </Link>

            </div>


            {/* 最近 Blog 列表 */}
            <div className="mt-6 divide-y divide-gray-200">

              {recentPosts.length > 0 ? (
                recentPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between gap-6 py-4"
                  >
                    {/* Blog 信息 */}
                    <div>
                      {/* Blog 标题 */}
                      <p className="font-medium text-gray-900">
                        {post.title}
                      </p>

                      {/* 分类和日期 */}
                      <p className="mt-1 text-sm text-gray-500">
                        {post.category} · {post.date}
                      </p>
                    </div>

                    {/* 编辑入口 */}
                    <Link
                      href={`/admin/posts/${post.id}/edit`}
                      className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
                    >
                      Edit
                    </Link>
                  </div>
                ))
              ) : (
                <p className="py-8 text-gray-500">
                  {dashboardData ? "No Blog posts yet." : "Recent blog posts are temporarily unavailable."}
                </p>
              )}

            </div>

          </div>

        </section>


        {/* 快速操作区域 */}
        <section className="mt-10">

          {/* 区域标题 */}
          <h2 className="text-xl font-bold text-gray-900">
            Quick Actions
          </h2>


          {/* 快速操作按钮 */}
          <div className="mt-5 flex flex-wrap gap-4">

            {/* 新增 Problem */}
            <Link
              href="/admin/problems/new"
              className="rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
            >
              Add Problem
            </Link>

            {/* 新增 Blog */}
            <Link
              href="/admin/posts/new"
              className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-medium text-gray-700 transition hover:border-blue-600 hover:text-blue-700"
            >
              Add Blog Post
            </Link>

            {/* 查看网站 */}
            <Link
              href="/"
              className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-medium text-gray-700 transition hover:border-blue-600 hover:text-blue-600"
            >
              View Website
            </Link>

          </div>

        </section>

      </div>
    </main>
  );
}
