import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bookingStatusSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "STORAGE"]);
    const input = await parseBody(request, bookingStatusSchema);
    const booking = await prisma.storageBooking.findUnique({
      where: { id: params.id },
      include: { storage: true }
    });
    if (!booking) throw new ApiError("Storage booking not found.", 404);

    const isProvider = booking.storage.userId === user.id;
    const isFarmer = booking.farmerId === user.id;
    if (!isProvider && !isFarmer) throw new ApiError("You do not have access to this booking.", 403);
    if (isFarmer && input.status !== "CANCELLED") {
      throw new ApiError("Farmers can only cancel their own storage request.", 403);
    }
    if (isProvider && ["CANCELLED", "REJECTED"].includes(input.status) && booking.status !== "PENDING") {
      throw new ApiError("Only pending requests can be rejected.", 409);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.storageBooking.update({
        where: { id: booking.id },
        data: { status: input.status }
      });

      if (isProvider && input.status === "ACCEPTED") {
        if (booking.quantityTonnes > booking.storage.availableTonnes) {
          throw new ApiError("Not enough available capacity to accept this request.", 409);
        }
        await tx.storageProvider.update({
          where: { id: booking.storageId },
          data: { availableTonnes: { decrement: booking.quantityTonnes } }
        });
      }
      if (isProvider && input.status === "COMPLETED") {
        await tx.storageProvider.update({
          where: { id: booking.storageId },
          data: { availableTonnes: { increment: booking.quantityTonnes } }
        });
      }
      return updated;
    });

    await notifyUser({
      userId: isProvider ? booking.farmerId : booking.storage.userId,
      type: "STORAGE",
      title: `Storage request ${input.status.toLowerCase()}`,
      body: `${booking.cropName} · ${booking.quantityTonnes} tonnes · ${booking.storage.facilityName}.`,
      link: isProvider ? "/dashboard/farmer?tab=storage" : "/dashboard/storage"
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
