import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { locationSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

// Alias endpoints documented as /location/start, /location/update and /location/stop.
// They delegate to the same validated logic through the canonical handlers.

async function assertFarmer(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, farmerId: true, buyerId: true, status: true, reference: true }
  });
  if (!order) throw new ApiError("Order not found.", 404);
  if (order.farmerId !== userId) throw new ApiError("Only the farmer can manage sharing.", 403);
  if (order.status === "COMPLETED") throw new ApiError("This order is completed.", 409);
  return order;
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const order = await assertFarmer(params.id, user.id);
    const input = await parseBody(request, locationSchema);
    const expiresAt = new Date(Date.now() + Number(process.env.AUTO_LOCATION_EXPIRY_HOURS || 6) * 3600_000);
    const location = await prisma.farmerLocation.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        farmerId: user.id,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy,
        label: input.label,
        active: true,
        expiresAt
      },
      update: {
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy,
        label: input.label,
        active: true,
        lastUpdatedAt: new Date(),
        expiresAt
      }
    });
    return ok(location);
  } catch (error) {
    return handleApiError(error);
  }
}
