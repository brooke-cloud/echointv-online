import Link from "next/link";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";
import { isCommunityAdmin } from "@/lib/community-policy";
import { createPost } from "./actions";

export const dynamic = "force-dynamic";

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ page?: string; error?: string; q?: string; sort?: string }> }) {
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 100);
  const sort = params.sort === "discussed" ? "discussed" : "latest";
  const where = q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { body: { contains: q, mode: "insensitive" as const } }] } : {};
  const queryString = new URLSearchParams({ ...(q ? { q } : {}), ...(sort !== "latest" ? { sort } : {}) });
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page || "1", 10) || 1));
  const session = await getCurrentUser();
  const admin = isCommunityAdmin(session);
  let result: Awaited<ReturnType<typeof prisma.communityPost.findMany>> = [];
  let count = 0;
  let unavailable = false;
  try {
    [result, count] = await Promise.all([
      prisma.communityPost.findMany({
        skip: (page - 1) * 16, take: 16,
        where,
        orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, ...(sort === "discussed" ? [{ comments: { _count: "desc" as const } }] : []), { createdAt: "desc" }],
        include: { author: { select: { name: true, role: true } }, _count: { select: { comments: true } } },
      }),
      prisma.communityPost.count({ where }),
    ]);
  } catch (error) {
    console.error("Community list unavailable", error);
    unavailable = true;
  }
  const posts = result as Awaited<ReturnType<typeof prisma.communityPost.findMany<{ include: { author: { select: { name: true; role: true } }; _count: { select: { comments: true } } } }>>>;

  return <main className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:px-8 sm:pt-20 sm:pb-14">
    <header className="mb-2"><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Echo INTV</p><h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">Community</h1><p className="mt-3 max-w-2xl text-slate-600">Share interview insights, discuss technical questions, and learn from candidates on the same journey.</p></header>
    {session ? <details className="mb-4"><summary className="flex cursor-pointer list-none justify-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:-mt-12"><span className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">Start a Discussion</span></summary><form id="start-discussion" action={createPost} className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold">Start a discussion</h2><input type="hidden" name="requestId" value={randomUUID()} />
      <label className="block text-sm font-semibold">Title<input name="title" required minLength={3} maxLength={160} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <label className="block text-sm font-semibold">Message<textarea name="body" required minLength={2} maxLength={10000} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      {admin && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="kind" value="ANNOUNCEMENT" /> Official announcement</label>}
      <button className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Publish</button>
    </form></details> : <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-5"><Link className="font-semibold text-blue-700" href="/login?redirect=/community">Sign in to join the discussion →</Link></div>}
    <form className="mb-5 flex flex-col gap-3 sm:flex-row" action="/community"><input name="q" defaultValue={q} aria-label="Search community posts" placeholder="Search post titles and content" className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3" /><select name="sort" defaultValue={sort} aria-label="Sort posts" className="rounded-lg border border-slate-300 bg-white px-4 py-3"><option value="latest">Latest</option><option value="discussed">Most Discussed</option></select><button className="rounded-lg border border-blue-600 px-5 py-3 font-semibold text-blue-700 hover:bg-blue-50">Search</button></form>
    <div className="mb-7 flex flex-wrap gap-2 text-sm"><span aria-current="page" className="rounded-full bg-blue-600 px-4 py-2 font-semibold text-white">All Posts</span><span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-500">Categories coming soon</span></div>
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="min-w-0">
    {params.error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">{params.error}</p>}

    {unavailable ? <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5">Community posts are temporarily unavailable. Please try again later.</p> : posts.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">{q ? "No posts match your search." : "No posts yet. Start the conversation."}</p> : <div className="space-y-4">{posts.map(post => <article key={post.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">{post.kind === "ANNOUNCEMENT" && <span className="rounded bg-blue-100 px-2 py-1 text-blue-800">Official announcement</span>}{post.pinnedAt && <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">Pinned</span>}</div>
      <Link href={`/community/post/${post.id}`} className="text-xl font-bold text-slate-950 hover:text-blue-700">{post.title}</Link>
      <p className="mt-2 line-clamp-3 whitespace-pre-wrap break-words text-slate-700">{post.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-500"><span>{post.author.name || "Member"}</span><time dateTime={post.createdAt.toISOString()}>{post.createdAt.toLocaleDateString("en-US")}</time><Link href={`/community/post/${post.id}`}>{post._count.comments} comments</Link></div>
    </article>)}</div>}
    {!unavailable && count > 16 && <nav aria-label="Community pages" className="mt-8 flex justify-center gap-4 text-sm font-semibold">{page > 1 && <Link href={`/community?${queryString}&page=${page - 1}`}>Previous</Link>}<span>Page {page} of {Math.ceil(count / 16)}</span>{page * 16 < count && <Link href={`/community?${queryString}&page=${page + 1}`}>Next</Link>}</nav>}
    </div><aside className="space-y-4"><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Community Guidelines</h2><p className="mt-3 text-sm leading-6 text-slate-600">Be respectful, share useful context, and protect confidential interview information.</p></section><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Official Updates</h2><Link href="/community" className="mt-3 inline-block text-sm font-semibold text-blue-700">Browse pinned announcements</Link></section></aside></div>
  </main>;
}
