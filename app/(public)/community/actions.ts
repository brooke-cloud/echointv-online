"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";
import { isCommunityAdmin, validCommunityText } from "@/lib/community-policy";
import { isCommunityCategory } from "@/lib/community-categories";

const clean = (value: FormDataEntryValue | null, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

async function actor() {
  const session = await getCurrentUser();
  if (!session) redirect("/login?redirect=/community");
  let user;
  try {
    user = await prisma.user.findUnique({ where: { id: session.id }, select: { id: true, email: true, role: true } });
  } catch {
    fail("Community is temporarily unavailable. Please try again.");
  }
  if (!user) redirect("/login?redirect=/community");
  return { ...user, admin: isCommunityAdmin(user) };
}

function fail(message: string): never {
  redirect(`/community?error=${encodeURIComponent(message)}`);
}

export async function createPost(form: FormData) {
  const user = await actor();
  const submittedCategory = form.get("category");
  if (submittedCategory !== null && !isCommunityCategory(submittedCategory)) fail("Please select a valid category.");
  const category = submittedCategory === null ? "GENERAL_DISCUSSION" : submittedCategory;
  if (!validCommunityText(form.get("title"), 3, 160) || !validCommunityText(form.get("body"), 2, 10000)) fail("Please enter a valid title and message.");
  const title = clean(form.get("title"), 160);
  const body = clean(form.get("body"), 10000);
  const requestId = clean(form.get("requestId"), 100) || randomUUID();
  const kind = form.get("kind") === "ANNOUNCEMENT" && user.admin ? "ANNOUNCEMENT" : "DISCUSSION";
  if (title.length < 3 || body.length < 2) fail("Please enter a title and message.");
  try {
    await prisma.communityPost.create({ data: { title, body, authorId: user.id, kind, category, requestId, pinnedAt: kind === "ANNOUNCEMENT" ? new Date() : null } });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") fail("This post was already submitted.");
    fail("Unable to publish right now. Please try again.");
  }
  revalidatePath("/community");
  redirect("/community");
}

export async function addComment(postId: string, form: FormData) {
  const user = await actor();
  if (!validCommunityText(form.get("body"), 2, 3000)) fail("Please enter a valid comment.");
  const body = clean(form.get("body"), 3000);
  const requestId = clean(form.get("requestId"), 100) || randomUUID();
  if (body.length < 2) fail("Please enter a comment.");
  try {
    await prisma.communityComment.create({ data: { postId, authorId: user.id, body, requestId } });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") fail("This comment was already submitted.");
    fail("Unable to add the comment. Please try again.");
  }
  revalidatePath("/community");
  redirect(`/community/post/${postId}`);
}

export async function managePost(postId: string, operation: "pin" | "unpin" | "delete") {
  const user = await actor();
  if (!user.admin) fail("Administrator access required.");
  if (!["pin", "unpin", "delete"].includes(operation)) fail("Invalid action.");
  try {
    if (operation === "delete") await prisma.communityPost.delete({ where: { id: postId } });
    else await prisma.communityPost.update({ where: { id: postId }, data: { pinnedAt: operation === "pin" ? new Date() : null } });
  } catch {
    fail("Unable to update this post. Please try again.");
  }
  revalidatePath("/community");
  redirect("/community");
}

export async function editAnnouncement(postId: string, form: FormData) {
  const user = await actor();
  if (!user.admin) fail("Administrator access required.");
  if (!validCommunityText(form.get("title"), 3, 160) || !validCommunityText(form.get("body"), 2, 10000)) fail("Please enter a valid title and message.");
  const title = clean(form.get("title"), 160);
  const body = clean(form.get("body"), 10000);
  if (title.length < 3 || body.length < 2) fail("Please enter a title and message.");
  let updated = 0;
  try {
    const result = await prisma.communityPost.updateMany({
      where: { id: postId, kind: "ANNOUNCEMENT" }, data: { title, body },
    });
    updated = result.count;
  } catch {
    fail("Unable to update the announcement. Please try again.");
  }
  if (!updated) fail("Announcement not found.");
  revalidatePath("/community");
  revalidatePath(`/community/post/${postId}`);
  redirect(`/community/post/${postId}`);
}

export async function deleteComment(commentId: string) {
  const user = await actor();
  if (!user.admin) fail("Administrator access required.");
  let comment;
  try {
    comment = await prisma.communityComment.delete({ where: { id: commentId }, select: { postId: true } });
  } catch {
    fail("Unable to delete this comment. Please try again.");
  }
  revalidatePath(`/community/post/${comment.postId}`);
  redirect(`/community/post/${comment.postId}`);
}
