"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";
import { isCommunityAdmin } from "@/lib/community-policy";

export async function moderateCommunityPost(id: string, operation: "pin" | "unpin" | "delete") {
  const session = await getCurrentUser();
  if (!session) redirect("/login?redirect=/admin/community");
  const actor = await prisma.user.findUnique({ where: { id: session.id }, select: { email: true, role: true } });
  if (!isCommunityAdmin(actor)) redirect("/");
  if (!id || !["pin", "unpin", "delete"].includes(operation)) redirect("/admin/community?error=Invalid+action");
  try {
    if (operation === "delete") await prisma.communityPost.delete({ where: { id } });
    else await prisma.communityPost.update({ where: { id }, data: { pinnedAt: operation === "pin" ? new Date() : null } });
  } catch {
    redirect("/admin/community?error=Unable+to+update+post");
  }
  revalidatePath("/community");
  revalidatePath(`/community/post/${id}`);
  revalidatePath("/admin/community");
  redirect("/admin/community");
}
