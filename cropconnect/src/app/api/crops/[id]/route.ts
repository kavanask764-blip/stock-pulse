import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { cropSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const listing = await prisma.cropListing.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        farmer: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            createdAt: true,
            farmerProfile: {
              select: { village: true, district: true, state: true, bio: true, profilePhoto: true }
            },
            reviewsReceived: { select: { rating: true } }
          }
        },
        _count: { select: { offers: true } }
      }
    });
    if (!listing) throw new ApiError("Crop listing not found.", 404);

    const user = await getCurrentUser();
    const ratings = listing.farmer.reviewsReceived;
    const avgRating = ratings.length
      ? Math.round((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length) * 10) / 10
      : null;

    return ok({
      ...listing,
      lat: undefined,
      lng: undefined,
      farmer: { ...listing.farmer, reviewsReceived: undefined, avgRating, reviewCount: ratings.length },
      canEdit: user?.id === listing.farmerId,
      isBuyer: user?.role === "BUYER",
      isSignedIn: Boolean(user)
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const existing = await prisma.cropListing.findUnique({ where: { id: params.id } });
    if (!existing) throw new ApiError("Crop listing not found.", 404);
    if (existing.farmerId !== user.id) throw new ApiError("You can only edit your own listings.", 403);

    const input = await parseBody(request, cropSchema);
    const hasOrder = await prisma.order.count({ where: { listingId: existing.id } });
    if (hasOrder && input.status !== "SOLD" && input.status !== "PAUSED") {
      // Quantity/price edits after an order exists are allowed for the remaining stock,
      // but the crop cannot be silently reopened as a fresh listing.
      if (existing.status === "SOLD" && input.status === "ACTIVE") {
        throw new ApiError("A sold listing cannot be reopened.", 409);
      }
    }

    const category = await prisma.cropCategory.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new ApiError("Crop category not found.", 404);

    const imageUrl = input.imageUrl
      ? input.imageUrl.startsWith("/uploads/") || input.imageUrl.startsWith("/assets/")
        ? input.imageUrl
        : null
      : existing.imageUrl;

    const listing = await prisma.cropListing.update({
      where: { id: existing.id },
      data: {
        cropName: input.cropName,
        categoryId: input.categoryId,
        imageUrl,
        description: input.description,
        quantity: input.quantity,
        unit: input.unit,
        expectedPrice: input.expectedPrice,
        quality: input.quality,
        harvestDate: input.harvestDate,
        village: input.village,
        district: input.district,
        state: input.state,
        pickupLocation: input.pickupLocation,
        lat: input.lat ?? existing.lat,
        lng: input.lng ?? existing.lng,
        status: input.status ?? existing.status
      },
      include: { category: true }
    });

    return ok(listing);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const listing = await prisma.cropListing.findUnique({
      where: { id: params.id },
      include: { _count: { select: { orders: true } } }
    });
    if (!listing) throw new ApiError("Crop listing not found.", 404);
    if (listing.farmerId !== user.id) throw new ApiError("You can only delete your own listings.", 403);
    if (listing._count.orders > 0) {
      throw new ApiError("This crop has order history. Mark it as SOLD instead of deleting it.", 409);
    }
    await prisma.cropListing.delete({ where: { id: listing.id } });
    return ok({ message: "Listing deleted." });
  } catch (error) {
    return handleApiError(error);
  }
}
