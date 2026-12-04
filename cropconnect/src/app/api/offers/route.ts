import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { offerSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

const publicPartySelect = {
  id: true,
  name: true,
  avatarUrl: true,
  createdAt: true,
  farmerProfile: { select: { village: true, district: true, state: true, bio: true } },
  buyerProfile: { select: { businessName: true, businessType: true, deliveryLocation: true } }
} as const;

export async function GET() {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);

    const where =
      user.role === "FARMER"
        ? { farmerId: user.id }
        : { buyerId: user.id };

    const offers = await prisma.purchaseOffer.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        listing: {
          select: { id: true, cropName: true, imageUrl: true, unit: true, quantity: true, district: true }
        },
        buyer: { select: publicPartySelect },
        farmer: { select: publicPartySelect },
        counters: { orderBy: { createdAt: "asc" } },
        order: { select: { id: true, reference: true, status: true } }
      }
    });

    return ok({ items: offers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(["BUYER"]);
    const input = await parseBody(request, offerSchema);

    const listing = await prisma.cropListing.findUnique({
      where: { id: input.listingId },
      include: { farmer: { select: { id: true, name: true } } }
    });
    if (!listing) throw new ApiError("Crop listing not found.", 404);
    if (listing.status !== "ACTIVE") throw new ApiError("This crop is no longer available.", 409);
    if (listing.farmerId === user.id) throw new ApiError("You cannot make an offer on your own crop.", 400);
    if (input.quantity > listing.quantity) {
      throw new ApiError(`Only ${listing.quantity} ${listing.unit} is available.`, 422);
    }

    const open = await prisma.purchaseOffer.findFirst({
      where: {
        listingId: listing.id,
        buyerId: user.id,
        status: { in: ["PENDING", "COUNTERED"] }
      }
    });
    if (open) {
      throw new ApiError("You already have an open negotiation for this crop. Continue it from your dashboard.", 409);
    }

    const offer = await prisma.purchaseOffer.create({
      data: {
        listingId: listing.id,
        buyerId: user.id,
        farmerId: listing.farmerId,
        quantity: input.quantity,
        offeredPrice: input.offeredPrice,
        deliveryLocation: input.deliveryLocation,
        preferredDate: input.preferredDate,
        message: input.message,
        contactPreference: input.contactPreference ?? "CHAT"
      },
      include: {
        listing: { select: { cropName: true, unit: true } },
        buyer: { select: { name: true } }
      }
    });

    await notifyUser({
      userId: listing.farmerId,
      type: "OFFER",
      title: "New buyer offer",
      body: `${user.name} offered ${formatINR(input.offeredPrice)}/kg for ${input.quantity} ${listing.unit} of ${listing.cropName}.`,
      link: "/dashboard/farmer?tab=offers"
    });

    return ok(offer, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
