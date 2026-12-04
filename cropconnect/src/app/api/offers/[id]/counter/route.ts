import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { counterSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { latestProposal, loadOfferForAction, notifyOfferUpdate } from "@/lib/offer-service";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const input = await parseBody(request, counterSchema);
    const { offer, role, otherUserId } = await loadOfferForAction(params.id, user.id);

    const proposal = latestProposal(offer);
    if (proposal.actorRole === role) {
      throw new ApiError("Wait for the other party to respond before countering again.", 409);
    }
    if (input.quantity > offer.listing.quantity) {
      throw new ApiError(`Only ${offer.listing.quantity} ${offer.listing.unit} is available.`, 422);
    }

    const counter = await prisma.$transaction(async (tx) => {
      const row = await tx.counterOffer.create({
        data: {
          offerId: offer.id,
          actorId: user.id,
          actorRole: role,
          price: input.price,
          quantity: input.quantity,
          message: input.message
        }
      });
      await tx.purchaseOffer.update({
        where: { id: offer.id },
        data: { status: "COUNTERED", latestActor: role }
      });
      return row;
    });

    await notifyOfferUpdate({
      userId: otherUserId,
      title: "Counter offer received",
      body: `${user.name} proposed ${formatINR(input.price)}/kg for ${input.quantity} ${offer.listing.unit} of ${offer.listing.cropName}.`,
      link: role === "FARMER" ? "/dashboard/farmer?tab=offers" : "/dashboard/buyer?tab=offers"
    });

    return ok(counter, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
