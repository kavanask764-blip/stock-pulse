import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { transportBookingSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase();
    const vehicleType = searchParams.get("vehicleType")?.trim();
    const providers = await prisma.transportProvider.findMany({
      where: { available: true, ...(vehicleType ? { vehicleType } : {}) },
      orderBy: { user: { name: "asc" } },
      include: { user: { select: { id: true, name: true, createdAt: true } } }
    });
    const filtered = q
      ? providers.filter(
          (p) =>
            p.user.name.toLowerCase().includes(q) ||
            p.serviceArea.toLowerCase().includes(q) ||
            p.vehicleType.toLowerCase().includes(q)
        )
      : providers;
    return ok({ items: filtered });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(["FARMER"]);
    const input = await parseBody(request, transportBookingSchema);
    const provider = await prisma.transportProvider.findUnique({
      where: { id: input.providerId },
      include: { user: { select: { id: true, name: true } } }
    });
    if (!provider || !provider.available) throw new ApiError("Transport provider is unavailable.", 404);

    if (input.orderId) {
      const order = await prisma.order.findUnique({ where: { id: input.orderId } });
      if (!order || order.farmerId !== user.id) throw new ApiError("Invalid order reference.", 403);
    }

    const booking = await prisma.transportBooking.create({
      data: {
        farmerId: user.id,
        providerId: provider.id,
        orderId: input.orderId,
        pickup: input.pickup,
        dropoff: input.dropoff,
        scheduledAt: input.scheduledAt,
        quantity: input.quantity,
        notes: input.notes
      },
      include: { provider: { include: { user: { select: { name: true } } } } }
    });

    await notifyUser({
      userId: provider.userId,
      type: "TRANSPORT",
      title: "New transport request",
      body: `${user.name} requested transport from ${input.pickup} to ${input.dropoff}.`,
      link: "/dashboard/transport"
    });

    return ok(booking, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
