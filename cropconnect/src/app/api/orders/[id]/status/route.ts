import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { orderStatusSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { notifyUser } from "@/lib/notifications";
import { publishToUser } from "@/lib/realtime";

export const dynamic = "force-dynamic";

const ACTOR_RULES: Record<string, "FARMER" | "BUYER" | "BOTH"> = {
  CONTACT_ENABLED: "BOTH",
  TRANSPORT_ARRANGED: "BOTH",
  DISPATCHED: "FARMER",
  DELIVERED: "BUYER",
  COMPLETED: "BOTH"
};

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const input = await parseBody(request, orderStatusSchema);
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: { listing: { select: { cropName: true, unit: true } } }
    });
    if (!order) throw new ApiError("Order not found.", 404);
    const role = order.farmerId === user.id ? "FARMER" : order.buyerId === user.id ? "BUYER" : null;
    if (!role) throw new ApiError("You do not have access to this order.", 403);

    const currentIndex = ORDER_STATUSES.indexOf(order.status as OrderStatus);
    const nextStatus = ORDER_STATUSES[currentIndex + 1];
    if (!nextStatus) throw new ApiError("This order is already completed.", 409);
    if (input.status !== nextStatus) {
      throw new ApiError(`The next valid status is ${ORDER_STATUS_LABELS[nextStatus]}.`, 409);
    }
    const rule = ACTOR_RULES[input.status];
    if (rule !== "BOTH" && rule !== role) {
      throw new ApiError(
        input.status === "DISPATCHED"
          ? "Only the farmer can mark the order as dispatched."
          : "Only the buyer can confirm delivery.",
        403
      );
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: input.status,
        ...(input.status === "COMPLETED" ? { completedAt: new Date() } : {})
      }
    });

    await prisma.message.create({
      data: {
        orderId: order.id,
        senderId: user.id,
        type: "SYSTEM",
        body: `Order status changed to ${ORDER_STATUS_LABELS[input.status]}.`
      }
    });

    const otherId = role === "FARMER" ? order.buyerId : order.farmerId;
    await notifyUser({
      userId: otherId,
      type: "ORDER",
      title: `Order ${order.reference} updated`,
      body: `${order.listing.cropName}: ${ORDER_STATUS_LABELS[input.status]}.`,
      link: `/orders/${order.id}`
    });
    publishToUser(otherId, "order", { orderId: order.id, status: input.status });

    return ok({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
