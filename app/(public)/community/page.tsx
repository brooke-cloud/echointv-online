import Link from "next/link";
import styles from "./CommunityLayout.module.css";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";
import { isCommunityAdmin } from "@/lib/community-policy";
import { createPost } from "./actions";
import { COMMUNITY_CATEGORIES, isCommunityCategory } from "@/lib/community-categories";
import { CategoryLabel, CommunityText } from "@/components/community/CategoryLabel";
import { CategorySelect } from "@/components/community/CategorySelect";
import { Code2, MessageCircle, BriefcaseBusiness, BookOpen, MessagesSquare, Layers3, Search, Megaphone, Flame, ShieldCheck, Plus, LayoutList } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ page?: string; error?: string; q?: string; sort?: string; category?: string }> }) {
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 100);
  const sort = params.sort === "discussed" ? "discussed" : "latest";
  const category = isCommunityCategory(params.category) ? params.category : undefined;
  const where = { ...(category ? { category } : {}), ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { body: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const queryString = new URLSearchParams({ ...(q ? { q } : {}), ...(sort !== "latest" ? { sort } : {}), ...(category ? { category } : {}) });
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page || "1", 10) || 1));
  const session = await getCurrentUser();
  const admin = isCommunityAdmin(session);
  let result: Awaited<ReturnType<typeof prisma.communityPost.findMany>> = [];
  let count = 0;
  let unavailable = false;
  let trending: Awaited<ReturnType<typeof prisma.communityPost.findMany<{ include: { _count: { select: { comments: true } } } }>>> = [];
  let announcements: typeof result = [];
  try {
    [result, count, trending, announcements] = await Promise.all([
      prisma.communityPost.findMany({
        skip: (page - 1) * 16, take: 16,
        where,
        orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, ...(sort === "discussed" ? [{ comments: { _count: "desc" as const } }] : []), { createdAt: "desc" }],
        include: { author: { select: { name: true, role: true } }, _count: { select: { comments: true } } },
      }),
      prisma.communityPost.count({ where }),
      prisma.communityPost.findMany({ where: { kind: "DISCUSSION" }, orderBy: [{ comments: { _count: "desc" } }, { createdAt: "desc" }], take: 3, include: { _count: { select: { comments: true } } } }),
      prisma.communityPost.findMany({ where: { kind: "ANNOUNCEMENT" }, orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], take: 3 }),
    ]);
  } catch (error) {
    console.error("Community list unavailable", error);
    unavailable = true;
  }
  const posts = result as Awaited<ReturnType<typeof prisma.communityPost.findMany<{ include: { author: { select: { name: true; role: true } }; _count: { select: { comments: true } } } }>>>;

  const categoryIcons = { GENERAL_DISCUSSION: MessagesSquare, INTERVIEW_EXPERIENCES: BookOpen, CODING_ALGORITHMS: Code2, SYSTEM_DESIGN: Layers3, BEHAVIORAL_INTERVIEWS: MessageCircle, CAREER_RECRUITING: BriefcaseBusiness };
  const baseQuery = { ...(q ? { q } : {}), ...(sort !== "latest" ? { sort } : {}) };
  return <main className="w-full min-w-0 bg-white px-4 pb-14 pt-8 sm:px-6 lg:px-8 2xl:px-10">
    <header className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold tracking-tight text-slate-950">Community</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600"><CommunityText en="A community for interview preparation, experience sharing, and career discussions." zh="交流面试准备经验、分享求职经历与职业话题的社区。" /></p></div></header>
    {session ? <details className="mb-6"><summary className="ml-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:-mt-14"><Plus size={16} aria-hidden="true" /><CommunityText en="Start a Discussion" zh="发起讨论" /></summary><form id="start-discussion" action={createPost} className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold">Start a discussion</h2><input type="hidden" name="requestId" value={randomUUID()} />
      <CategorySelect />
      <label className="block text-sm font-semibold">Title<input name="title" required minLength={3} maxLength={160} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <label className="block text-sm font-semibold">Message<textarea name="body" required minLength={2} maxLength={10000} rows={5} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      {admin && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="kind" value="ANNOUNCEMENT" /> Official announcement</label>}
      <button className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Publish</button>
    </form></details> : <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-5"><Link className="font-semibold text-blue-700" href="/login?redirect=/community">Sign in to join the discussion →</Link></div>}
    <div className={styles.grid}><nav aria-label="Community categories" className="min-w-0 self-start rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-20"><h2 className="mb-2 hidden items-center gap-2 px-3 pt-2 text-xs font-bold uppercase tracking-wider text-slate-500 lg:flex"><LayoutList size={16} aria-hidden="true" /><CommunityText en="Categories" zh="分类" /></h2><div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"><Link href={`/community?${new URLSearchParams(baseQuery)}`} aria-current={!category ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold lg:w-full ${!category ? "bg-blue-50 text-blue-700" : "text-slate-700 transition-colors hover:bg-slate-50"}`}><LayoutList size={16} aria-hidden="true" /><CommunityText en="All Posts" zh="全部帖子" /></Link>{[...COMMUNITY_CATEGORIES].sort((a,b)=>a==="GENERAL_DISCUSSION"?-1:b==="GENERAL_DISCUSSION"?1:0).map(item => {const Icon=categoryIcons[item];return <Link key={item} href={`/community?${new URLSearchParams({ ...baseQuery, category: item })}`} aria-current={category === item ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium lg:w-full ${category === item ? "bg-blue-50 text-blue-700" : "text-slate-700 transition-colors hover:bg-slate-50"}`}><Icon size={16} aria-hidden="true" /><CategoryLabel category={item} /></Link>})}</div></nav><div className="min-w-0">
    <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between"><nav aria-label="Sort discussions" className="flex gap-1 text-sm font-semibold"><Link href={`/community?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}) })}`} aria-current={sort === "latest" ? "page" : undefined} className={`rounded-lg px-3 py-2.5 transition-colors ${sort === "latest" ? "bg-blue-50 text-blue-700" : "text-slate-700 transition-colors hover:bg-slate-50"}`}><CommunityText en="Latest" zh="最新" /></Link><Link href={`/community?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}), sort: "discussed" })}`} aria-current={sort === "discussed" ? "page" : undefined} className={`rounded-lg px-3 py-2.5 transition-colors ${sort === "discussed" ? "bg-blue-50 text-blue-700" : "text-slate-700 transition-colors hover:bg-slate-50"}`}><CommunityText en="Most Discussed" zh="最多讨论" /></Link></nav><form className="flex min-w-0 items-center gap-2" action="/community">{category && <input type="hidden" name="category" value={category} />}<input type="hidden" name="sort" value={sort} /><Search size={17} className="shrink-0 text-slate-400" aria-hidden="true" /><input name="q" defaultValue={q} aria-label="Search discussions" placeholder="Search discussions..." className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-2 focus:outline-offset-1 focus:outline-blue-500" /><button className="rounded-lg border border-blue-600 px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 font-semibold text-blue-700 hover:bg-blue-50"><CommunityText en="Search" zh="搜索" /></button></form></div>
    {params.error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">{params.error}</p>}

    {unavailable ? <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5">Community posts are temporarily unavailable. Please try again later.</p> : posts.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">{q ? <CommunityText en="No posts match your search." zh="没有找到匹配的帖子。" /> : category ? <CommunityText en="No posts in this category yet. Try another category or start a discussion." zh="这个分类还没有帖子。试试其他分类，或发起讨论。" /> : <CommunityText en="No posts yet. Start the conversation." zh="还没有帖子，来发起第一个讨论吧。" />}</p> : <div className="space-y-3">{posts.map(post => <article key={post.id} className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300 focus-within:border-blue-300 sm:p-6">
      <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">{post.kind === "ANNOUNCEMENT" && <span className="rounded bg-blue-100 px-2 py-1 text-blue-800">Official announcement</span>}{post.pinnedAt && <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">Pinned</span>}</div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm"><span className="flex size-8 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-700" aria-hidden="true">{(post.author.name || "M").slice(0,1).toUpperCase()}</span><span className="font-semibold text-slate-800">{post.author.name || "Member"}</span><time className="text-slate-500" dateTime={post.createdAt.toISOString()}>{post.createdAt.toLocaleDateString("en-US")}</time><span className="ml-auto rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700"><CategoryLabel category={post.category} /></span></div>
      <Link href={`/community/post/${post.id}`} className="text-lg font-bold leading-snug text-slate-950 transition-colors hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600">{post.title}</Link>
      <p className="mt-2.5 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{post.body}</p>
      <div className="mt-4 border-t border-slate-100 pt-3.5 text-sm text-slate-500"><Link className="inline-flex items-center gap-1.5 rounded text-slate-500 transition-colors hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600" href={`/community/post/${post.id}`}><MessageCircle size={15} aria-hidden="true" />{post._count.comments} comments</Link></div>
    </article>)}</div>}
    {!unavailable && count > 16 && <nav aria-label="Community pages" className="mt-8 flex justify-center gap-4 text-sm font-semibold">{page > 1 && <Link href={`/community?${queryString}&page=${page - 1}`}>Previous</Link>}<span>Page {page} of {Math.ceil(count / 16)}</span>{page * 16 < count && <Link href={`/community?${queryString}&page=${page + 1}`}>Next</Link>}</nav>}
    </div><aside className={styles.aside}><section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5"><h2 className="flex items-center gap-2 font-bold text-slate-900"><Flame size={18} className="text-orange-500" aria-hidden="true" /><CommunityText en="Trending Discussions" zh="热门讨论" /></h2><ol className="mt-4 space-y-3">{trending.map((post,index)=><li key={post.id} className="flex gap-3 border-b border-slate-100 pb-3 text-sm last:border-0 last:pb-0"><span className="font-bold text-blue-600">{index+1}</span><div className="min-w-0"><Link className="line-clamp-2 font-medium text-slate-800 hover:text-blue-700" href={`/community/post/${post.id}`}>{post.title}</Link><span className="mt-1 block text-xs text-slate-500">{post._count.comments} <CommunityText en="comments" zh="条评论" /></span></div></li>)}{!unavailable && trending.length===0 && <li className="text-sm text-slate-500"><CommunityText en="No trending discussions yet. Start a discussion to get the conversation going." zh="暂无热门讨论。发起讨论，开启交流吧。" /></li>}</ol></section><section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5"><h2 className="flex items-center gap-2 font-bold text-slate-900"><Megaphone size={18} className="text-blue-600" aria-hidden="true" /><CommunityText en="Official Announcements" zh="官方公告" /></h2><div className="mt-4 space-y-3">{announcements.map(post=><Link key={post.id} href={`/community/post/${post.id}`} className="flex gap-2 border-b border-slate-100 pb-3 text-sm text-slate-700 last:border-0 last:pb-0 hover:text-blue-700"><Megaphone size={16} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" /><span className="min-w-0"><span className="line-clamp-2 font-medium">{post.title}</span><time className="mt-1 block text-xs text-slate-500" dateTime={post.createdAt.toISOString()}>{post.createdAt.toLocaleDateString("en-US")}</time></span></Link>)}{!unavailable && announcements.length===0 && <p className="text-sm text-slate-500"><CommunityText en="No announcements yet." zh="暂无公告。" /></p>}</div></section><section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5"><h2 className="flex items-center gap-2 font-bold text-slate-900"><ShieldCheck size={18} className="text-blue-600" aria-hidden="true" /><CommunityText en="Community Guidelines" zh="社区规范" /></h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600"><li><CommunityText en="Be respectful and constructive." zh="尊重他人，理性交流。" /></li><li><CommunityText en="Share genuine interview experiences and preparation tips." zh="分享真实的面试经历和准备心得。" /></li><li><CommunityText en="Keep content relevant to interviews, careers, and professional growth." zh="内容围绕面试、职业和专业成长。" /></li><li><CommunityText en="Do not post confidential or proprietary information." zh="请勿发布机密或专有信息。" /></li></ul></section></aside></div>
  </main>;
}
