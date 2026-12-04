import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { storageBookingSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase();
    const crop = searchParams.get("crop")?.trim().toLowerCase();
    const district = searchParams.get("district")?.trim().toLowerCase();
    const facilities = await prisma.storageProvider.findMany({
      where: { available: true },
      orderBy: { user: { name: "asc" } },
      include: { user: { select: { id: true, name: true } } }
    });
    const items = facilities.filter((f) => {
      if (district && !f.district.toLowerCase().includes(district)) return false;
      if (crop && !f.cropTypes.toLowerCase().includes(crop)) return false;
      if (q) {
        return (
          f.facilityName.toLowerCase().includes(q) ||
          f.location.toLowerCase().includes(q) ||
          f.cropTypes.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(["FARMER"]);
    const input = await parseBody(request, storageBookingSchema);
    if (input.toDate <= input.fromDate) throw new ApiError("Move-out date must be after move-in date.", 422);

    const facility = await prisma.storageProvider.findUnique({ where: { id: input.storageId } });
    if (!facility || !facility.available) throw new ApiError("Storage facility is unavailable.", 404);
    if (input.quantityTonnes > facility.availableTonnes) {
      throw new ApiError(`Only ${facility.availableTonnes} tonnes are currently available.`, 422);
    }
    if (input.orderId) {
      const order = await prisma.order.findUnique({ where: { id: input.orderId } });
      if (!order || order.farmerId !== user.id) throw new ApiError("Invalid order reference.", 403);
    }

    const booking = await prisma.storageBooking.create({
      data: {
        farmerId: user.id,
        storageId: facility.id,
        orderId: input.orderId,
        cropName: input.cropName,
        quantityTonnes: input.quantityTonnes,
        fromDate: input.fromDate,
        toDate: input.toDate,
        notes: input.notes
      },
      include: { storage: true }
    });

    await notifyUser({
      userId: facility.userId,
      type: "STORAGE",
      title: "New storage request",
      body: `${user.name} requested ${input.quantityTonnes} tonnes for ${input.cropName}.`,
      link: "/dashboard/storage"
    });

    return ok(booking, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
