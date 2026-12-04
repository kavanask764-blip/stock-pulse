import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, ok, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: { conversationId: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const order = await prisma.order.findUnique({
      where: { id: params.conversationId },
      select: { id: true, farmerId: true, buyerId: true, reference: true }
    });
    if (!order) throw new ApiError("Conversation not found.", 404);
    if (order.farmerId !== user.id && order.buyerId !== user.id) {
      throw new ApiError("You do not have access to this conversation.", 403);
    }

    await prisma.message.updateMany({
      where: { orderId: order.id, senderId: { not: user.id }, readAt: null },
      data: { readAt: new Date() }
    });

    const messages = await prisma.message.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: "asc" },
      take: 300,
      include: { sender: { select: { id: true, name: true, role: true, avatarUrl: true } } }
    });

    return ok({ messages, reference: order.reference });
  } catch (error) {
    return handleApiError(error);
  }
}
