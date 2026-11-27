import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parse } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { isCommunityAdmin } from "../lib/community-policy.ts";

const local = parse(readFileSync(".env.local"));
const production = parse(readFileSync(".env")).DATABASE_URL;
const pooled = new URL(local.DATABASE_URL);
const direct = new URL(local.DIRECT_URL);
if (pooled.hostname !== "ep-broad-art-ae2pwx93-pooler.c-2.us-east-2.aws.neon.tech" ||
    direct.hostname !== "ep-broad-art-ae2pwx93.c-2.us-east-2.aws.neon.tech" ||
    pooled.hostname === new URL(production).hostname) throw new Error("Unsafe database target.");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: local.DIRECT_URL, connectionTimeoutMillis: 8000, query_timeout: 8000, statement_timeout: 8000 }) });
const rollback = new Error("INTENTIONAL_ROLLBACK");
try {
  await prisma.$transaction(async (tx) => {
    const id = randomUUID();
    const user = await tx.user.create({ data: { email: `community-check-${id}@example.invalid`, password: "test-only", role: "USER" } });
    const admin = await tx.user.create({ data: { email: `community-admin-${id}@example.invalid`, password: "test-only", role: "ADMIN" } });
    if (isCommunityAdmin(user) || !isCommunityAdmin(admin)) throw new Error("Role policy failed.");
    const first = await tx.communityPost.create({ data: { authorId: user.id, title: "Test discussion", body: "Hello community", requestId: randomUUID() } });
    const pinned = await tx.communityPost.create({ data: { authorId: admin.id, title: "Test announcement", body: "Official update", kind: "ANNOUNCEMENT", pinnedAt: new Date(), requestId: randomUUID() } });
    await tx.communityComment.create({ data: { authorId: user.id, postId: pinned.id, body: "Thanks", requestId: randomUUID() } });
    const posts = await tx.communityPost.findMany({ where: { id: { in: [first.id, pinned.id] } }, orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], take: 1, include: { author: { select: { name: true, role: true } }, _count: { select: { comments: true } } } });
    if (posts.length !== 1 || posts[0].id !== pinned.id || posts[0]._count.comments !== 1) throw new Error("List/order/count failed.");
    const detail = await tx.communityPost.findUnique({ where: { id: pinned.id }, include: { comments: { orderBy: { createdAt: "asc" }, skip: 0, take: 30, include: { author: { select: { name: true } } } } } });
    if (detail?.comments.length !== 1) throw new Error("Comment relation failed.");
    const secondPage = await tx.communityPost.findMany({ where: { id: { in: [first.id, pinned.id] } }, orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], skip: 1, take: 1 });
    if (secondPage[0]?.id !== first.id) throw new Error("Pagination failed.");
    await tx.communityPost.update({ where: { id: first.id }, data: { pinnedAt: new Date() } });
    await tx.communityPost.update({ where: { id: first.id }, data: { pinnedAt: null } });
    await tx.communityPost.delete({ where: { id: pinned.id } });
    if (await tx.communityComment.count({ where: { postId: pinned.id } })) throw new Error("Cascade delete failed.");
    console.log("Development Community Prisma transaction checks passed; rolling back synthetic data.");
    throw rollback;
  }, { maxWait: 8000, timeout: 30000 });
} catch (error) {
  if (error !== rollback) throw error;
} finally {
  await prisma.$disconnect();
}
