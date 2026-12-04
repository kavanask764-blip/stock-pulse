import { prisma } from "@/lib/prisma";
import { handleApiError, ok, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const where = user.role === "FARMER" ? { farmerId: user.id } : { buyerId: user.id };
    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        listing: { select: { id: true, cropName: true, imageUrl: true, unit: true, category: { select: { name: true } } } },
        farmer: { select: { id: true, name: true, avatarUrl: true } },
        buyer: {
          select: {
            id: true, name: true, avatarUrl: true,
            buyerProfile: { select: { businessName: true } }
          }
        },
        location: { select: { active: true, lastUpdatedAt: true, expiresAt: true } }
      }
    });
    return ok({ items: orders });
  } catch (error) {
    return handleApiError(error);
  }
}
