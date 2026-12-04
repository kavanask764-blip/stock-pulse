import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser(["FARMER", "STORAGE"]);
    const where =
      user.role === "FARMER" ? { farmerId: user.id } : { storage: { userId: user.id } };
    const bookings = await prisma.storageBooking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        storage: { include: { user: { select: { name: true } } } },
        farmer: { select: { id: true, name: true, phone: true } },
        order: { select: { id: true, reference: true } }
      }
    });
    return ok({ items: bookings });
  } catch (error) {
    return handleApiError(error);
  }
}
