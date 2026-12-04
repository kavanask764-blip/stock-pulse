import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { messageSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";
import { publishToUser } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const input = await parseBody(request, messageSchema);
    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      select: { id: true, farmerId: true, buyerId: true, reference: true, listing: { select: { cropName: true } } }
    });
    if (!order) throw new ApiError("Order not found.", 404);
    if (order.farmerId !== user.id && order.buyerId !== user.id) {
      throw new ApiError("You do not have access to this conversation.", 403);
    }

    const message = await prisma.message.create({
      data: { orderId: order.id, senderId: user.id, body: input.body, type: "TEXT" },
      include: { sender: { select: { id: true, name: true, role: true, avatarUrl: true } } }
    });

    const otherId = order.farmerId === user.id ? order.buyerId : order.farmerId;
    await notifyUser({
      userId: otherId,
      type: "MESSAGE",
      title: "New message",
      body: `${user.name}: ${input.body.slice(0, 90)}`,
      link: `/orders/${order.id}`
    });
    publishToUser(otherId, "message", { orderId: order.id, message });

    return ok(message, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
