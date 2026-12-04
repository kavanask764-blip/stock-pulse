import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, ok, requireUser } from "@/lib/api";
import { ORDER_STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        listing: { include: { category: { select: { name: true } } } },
        farmer: {
          select: {
            id: true, name: true, phone: true, avatarUrl: true,
            farmerProfile: { select: { village: true, district: true, state: true } }
          }
        },
        buyer: {
          select: {
            id: true, name: true, phone: true, avatarUrl: true,
            buyerProfile: { select: { businessName: true, businessType: true, deliveryLocation: true } }
          }
        },
        offer: { include: { counters: { orderBy: { createdAt: "asc" } } } },
        location: true,
        transport: {
          select: { id: true, status: true, scheduledAt: true, provider: { select: { vehicleType: true, user: { select: { name: true } } } } }
        },
        reviews: true
      }
    });
    if (!order) throw new ApiError("Order not found.", 404);
    if (order.farmerId !== user.id && order.buyerId !== user.id) {
      throw new ApiError("You do not have access to this order.", 403);
    }

    let location = order.location;
    if (location?.active && location.expiresAt.getTime() < Date.now()) {
      location = await prisma.farmerLocation.update({
        where: { id: location.id },
        data: { active: false }
      });
    }

    return ok({
      ...order,
      location,
      role: order.farmerId === user.id ? "FARMER" : "BUYER",
      canAdvanceTo:
        ORDER_STATUSES[ORDER_STATUSES.indexOf(order.status as (typeof ORDER_STATUSES)[number]) + 1] ?? null
    });
  } catch (error) {
    return handleApiError(error);
  }
}
