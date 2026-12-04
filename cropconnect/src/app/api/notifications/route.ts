import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: limit
      }),
      prisma.notification.count({ where: { userId: user.id, read: false } })
    ]);
    return ok({ items, unread });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireUser();
    let body: { id?: string; all?: boolean } = {};
    try {
      body = await request.json();
    } catch {
      body = { all: true };
    }
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: user.id },
        data: { read: true }
      });
    } else {
      await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
    }
    return ok({ message: "Notifications marked as read." });
  } catch (error) {
    return handleApiError(error);
  }
}
