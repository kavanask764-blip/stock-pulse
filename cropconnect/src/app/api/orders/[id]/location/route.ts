import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { locationSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export const dynamic = "force-dynamic";

function expiryHours() {
  const parsed = Number(process.env.AUTO_LOCATION_EXPIRY_HOURS || 6);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 48) : 6;
}

async function loadParticipantOrder(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, reference: true, farmerId: true, buyerId: true, status: true, listing: { select: { cropName: true } } }
  });
  if (!order) throw new ApiError("Order not found.", 404);
  if (order.farmerId !== userId && order.buyerId !== userId) {
    throw new ApiError("You do not have access to this order.", 403);
  }
  return order;
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const order = await loadParticipantOrder(params.id, user.id);
    if (order.farmerId !== user.id) throw new ApiError("Only the farmer can share this location.", 403);
    if (order.status === "COMPLETED") throw new ApiError("This order is already completed.", 409);

    const input = await parseBody(request, locationSchema);
    const expiresAt = new Date(Date.now() + expiryHours() * 60 * 60 * 1000);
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
        consentAt: new Date(),
        lastUpdatedAt: new Date(),
        expiresAt
      },
      update: {
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy,
        label: input.label,
        active: true,
        consentAt: new Date(),
        lastUpdatedAt: new Date(),
        expiresAt
      }
    });

    await notifyUser({
      userId: order.buyerId,
      type: "ORDER",
      title: "Farmer shared a live location",
      body: `${user.name} started sharing their location for ${order.reference}.`,
      link: `/orders/${order.id}`
    });

    return ok(location);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const order = await loadParticipantOrder(params.id, user.id);
    if (order.farmerId !== user.id) throw new ApiError("Only the farmer can update this location.", 403);
    const input = await parseBody(request, locationSchema);

    const existing = await prisma.farmerLocation.findUnique({ where: { orderId: order.id } });
    if (!existing) throw new ApiError("Start sharing your location first.", 404);
    if (!existing.active || existing.expiresAt.getTime() < Date.now()) {
      throw new ApiError("Location sharing has stopped or expired. Start it again if needed.", 409);
    }

    const location = await prisma.farmerLocation.update({
      where: { id: existing.id },
      data: {
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy,
        label: input.label,
        lastUpdatedAt: new Date()
      }
    });
    return ok(location);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const order = await loadParticipantOrder(params.id, user.id);
    let location = await prisma.farmerLocation.findUnique({ where: { orderId: order.id } });
    if (location?.active && location.expiresAt.getTime() < Date.now()) {
      location = await prisma.farmerLocation.update({
        where: { id: location.id },
        data: { active: false }
      });
    }
    return ok({
      location,
      order: { id: order.id, reference: order.reference, cropName: order.listing.cropName },
      viewerRole: order.farmerId === user.id ? "FARMER" : "BUYER"
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER"]);
    const order = await loadParticipantOrder(params.id, user.id);
    if (order.farmerId !== user.id) throw new ApiError("Only the farmer can stop sharing.", 403);

    const existing = await prisma.farmerLocation.findUnique({ where: { orderId: order.id } });
    if (!existing) return ok({ message: "Location is not being shared." });

    const location = await prisma.farmerLocation.update({
      where: { id: existing.id },
      data: { active: false }
    });
    await notifyUser({
      userId: order.buyerId,
      type: "ORDER",
      title: "Location sharing stopped",
      body: `Live location sharing was stopped for ${order.reference}.`,
      link: `/orders/${order.id}`
    });
    return ok(location);
  } catch (error) {
    return handleApiError(error);
  }
}
