import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { moderateCommunityPost } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminCommunityPage({ searchParams }: { searchParams: Promise<{ page?: string; error?: string }> }) {
  const query = await searchParams;
  const requested = Number.parseInt(query.page || "1", 10);
  const page = Number.isFinite(requested) ? Math.max(1, Math.min(10000, requested)) : 1;
  const [posts, count] = await Promise.all([
    prisma.communityPost.findMany({ orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], skip: (page - 1) * 20, take: 20, include: { author: { select: { name: true, email: true } }, _count: { select: { comments: true } } } }),
    prisma.communityPost.count(),
  ]);
  return <section className="mx-auto max-w-6xl space-y-6">
    <header><h1 className="text-2xl font-bold text-slate-950">社区管理</h1><p className="mt-1 text-sm text-slate-600">管理帖子和公告的置顶状态与删除操作。共 {count} 条内容。</p></header>
    {query.error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800">{query.error}</p>}
    {posts.length === 0 ? <p className="rounded-xl bg-white p-8 text-center text-slate-600">暂无社区内容。</p> : <div className="space-y-3">{posts.map(post => <article key={post.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="mb-2 flex gap-2 text-xs font-semibold">{post.kind === "ANNOUNCEMENT" && <span className="rounded bg-blue-100 px-2 py-1 text-blue-800">官方公告</span>}{post.pinnedAt && <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">已置顶</span>}</div><Link href={`/community/post/${post.id}`} className="font-bold text-slate-900 hover:text-blue-700">{post.title}</Link><p className="mt-1 text-sm text-slate-500">{post.author.name || post.author.email} · {post.createdAt.toLocaleString("zh-CN")} · {post._count.comments} 条评论</p></div><div className="flex items-center gap-4 text-sm"><form action={moderateCommunityPost.bind(null, post.id, post.pinnedAt ? "unpin" : "pin")}><button className="font-semibold text-blue-700 hover:underline">{post.pinnedAt ? "取消置顶" : "置顶"}</button></form><ConfirmDeleteButton action={moderateCommunityPost.bind(null, post.id, "delete")} itemName={post.title} /></div></div>
    </article>)}</div>}
    {count > 20 && <nav aria-label="社区管理分页" className="flex justify-center gap-5 text-sm font-semibold text-blue-700">{page > 1 && <Link href={`/admin/community?page=${page - 1}`}>上一页</Link>}<span className="text-slate-600">第 {page} / {Math.ceil(count / 20)} 页</span>{page * 20 < count && <Link href={`/admin/community?page=${page + 1}`}>下一页</Link>}</nav>}
  </section>;
}
