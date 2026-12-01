import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";
import { isCommunityAdmin } from "@/lib/community-policy";
import { addComment, deleteComment, editAnnouncement } from "../../actions";
import { CategoryLabel } from "@/components/community/CategoryLabel";

export const dynamic = "force-dynamic";

export default async function CommunityPostPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const page = Math.max(1, Math.min(10000, Number.parseInt(query.page || "1", 10) || 1));
  const session = await getCurrentUser();
  let post;
  try {
    post = await prisma.communityPost.findUnique({
      where: { id },
      include: {
        author: { select: { name: true } },
        _count: { select: { comments: true } },
        comments: {
          orderBy: { createdAt: "asc" }, skip: (page - 1) * 30, take: 30,
          include: { author: { select: { name: true } } },
        },
      },
    });
  } catch (error) {
    console.error("Community post unavailable", error);
    return <main className="mx-auto max-w-4xl px-5 py-12"><p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5">This discussion is temporarily unavailable. Please try again later.</p></main>;
  }
  if (!post) notFound();
  const admin = isCommunityAdmin(session);
  return <main className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
    <Link href="/community" className="text-sm font-semibold text-blue-700">Back to community</Link>
    {query.error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">{query.error}</p>}
    <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex gap-2 text-xs font-bold">{post.kind === "ANNOUNCEMENT" && <span className="rounded bg-blue-100 px-2 py-1 text-blue-800">Official announcement</span>}{post.pinnedAt && <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">Pinned</span>}</div>
      <h1 className="mt-3 text-3xl font-bold text-slate-950">{post.title}</h1>
      <span className="mt-3 inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700"><CategoryLabel category={post.category} /></span>
      <p className="mt-3 text-sm text-slate-500">{post.author.name || "Member"} · <time dateTime={post.createdAt.toISOString()}>{post.createdAt.toLocaleString("en-US")}</time></p>
      <p className="mt-6 whitespace-pre-wrap break-words leading-7 text-slate-700">{post.body}</p>
      {admin && post.kind === "ANNOUNCEMENT" && <form action={editAnnouncement.bind(null, post.id)} className="mt-6 space-y-3 border-t border-slate-200 pt-5">
        <h2 className="font-semibold">Edit announcement</h2>
        <label className="block text-sm">Title<input name="title" defaultValue={post.title} required minLength={3} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-300 p-2" /></label>
        <label className="block text-sm">Message<textarea name="body" defaultValue={post.body} required minLength={2} maxLength={10000} rows={5} className="mt-1 w-full rounded-lg border border-slate-300 p-2" /></label>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save announcement</button>
      </form>}
    </article>
    <section className="mt-8">
      <h2 className="mb-4 text-xl font-bold">Comments ({post._count.comments})</h2>
      <div className="space-y-3">{post.comments.map(comment => <article key={comment.id} className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold">{comment.author.name || "Member"} <time className="ml-2 font-normal text-slate-500" dateTime={comment.createdAt.toISOString()}>{comment.createdAt.toLocaleString("en-US")}</time></p>
        <p className="mt-2 whitespace-pre-wrap break-words text-slate-700">{comment.body}</p>
        {admin && <div className="mt-2 text-xs"><ConfirmDeleteButton action={deleteComment.bind(null, comment.id)} itemName="this comment" /></div>}
      </article>)}</div>
      {post._count.comments > 30 && <nav aria-label="Comment pages" className="mt-5 flex gap-4 text-sm font-semibold text-blue-700">{page > 1 && <Link href={`/community/post/${id}?page=${page - 1}`}>Previous</Link>}<span className="text-slate-600">Page {page} of {Math.ceil(post._count.comments / 30)}</span>{page * 30 < post._count.comments && <Link href={`/community/post/${id}?page=${page + 1}`}>Next</Link>}</nav>}
      {session ? <form action={addComment.bind(null, post.id)} className="mt-6 space-y-3"><input type="hidden" name="requestId" value={randomUUID()} /><label className="block text-sm font-semibold">Add a comment<textarea name="body" required minLength={2} maxLength={3000} rows={4} className="mt-2 w-full rounded-lg border border-slate-300 p-3" /></label><button className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white">Comment</button></form> : <Link className="mt-5 inline-block text-blue-700" href="/login?redirect=/community">Sign in to comment</Link>}
    </section>
  </main>;
}
