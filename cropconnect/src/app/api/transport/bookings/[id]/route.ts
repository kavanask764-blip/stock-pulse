import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bookingStatusSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "TRANSPORT"]);
    const input = await parseBody(request, bookingStatusSchema);
    const booking = await prisma.transportBooking.findUnique({
      where: { id: params.id },
      include: { provider: true, farmer: { select: { id: true, name: true } } }
    });
    if (!booking) throw new ApiError("Transport booking not found.", 404);

    const isProvider = booking.provider.userId === user.id;
    const isFarmer = booking.farmerId === user.id;
    if (!isProvider && !isFarmer) throw new ApiError("You do not have access to this booking.", 403);

    if (isFarmer && input.status !== "CANCELLED") {
      throw new ApiError("Farmers can only cancel their own transport request.", 403);
    }
    if (isProvider && input.status === "CANCELLED" && !["PENDING", "ACCEPTED"].includes(booking.status)) {
      throw new ApiError("This booking can no longer be cancelled.", 409);
    }

    const updated = await prisma.transportBooking.update({
      where: { id: booking.id },
      data: { status: input.status }
    });

    const notifyUserId = isProvider ? booking.farmerId : booking.provider.userId;
    await notifyUser({
      userId: notifyUserId,
      type: "TRANSPORT",
      title: `Transport booking ${input.status.toLowerCase().replace("_", " ")}`,
      body: `${booking.quantity} from ${booking.pickup} to ${booking.dropoff}.`,
      link: isProvider ? "/dashboard/farmer?tab=transport" : "/dashboard/transport"
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
