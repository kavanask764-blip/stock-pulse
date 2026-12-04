import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, ok, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const offer = await prisma.purchaseOffer.findUnique({
      where: { id: params.id },
      include: {
        listing: true,
        buyer: {
          select: {
            id: true, name: true, avatarUrl: true,
            buyerProfile: { select: { businessName: true, businessType: true, deliveryLocation: true } }
          }
        },
        farmer: {
          select: {
            id: true, name: true, avatarUrl: true,
            farmerProfile: { select: { village: true, district: true, state: true } }
          }
        },
        counters: { orderBy: { createdAt: "asc" }, include: { actor: { select: { id: true, name: true, role: true } } } },
        order: { select: { id: true, reference: true, status: true } }
      }
    });
    if (!offer) throw new ApiError("Offer not found.", 404);
    if (offer.buyerId !== user.id && offer.farmerId !== user.id) {
      throw new ApiError("You do not have access to this offer.", 403);
    }
    return ok(offer);
  } catch (error) {
    return handleApiError(error);
  }
}
