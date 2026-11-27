import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user-auth";

export async function PATCH(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = typeof body === "object" && body !== null && "name" in body
    ? (body as { name: unknown }).name
    : null;
  if (typeof name !== "string") {
    return Response.json({ error: "Enter a username." }, { status: 400 });
  }

  const trimmedName = name.trim();
  if (Array.from(trimmedName).length < 2 || Array.from(trimmedName).length > 40 || /[\u0000-\u001f\u007f]/u.test(trimmedName)) {
    return Response.json({ error: "Username must be 2–40 characters without control characters." }, { status: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: trimmedName },
      select: { name: true },
    });
    return Response.json({ name: updated.name });
  } catch {
    return Response.json({ error: "Could not save your username. Please try again." }, { status: 500 });
  }
}
