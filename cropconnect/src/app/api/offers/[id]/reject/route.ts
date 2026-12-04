import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, ok, requireUser } from "@/lib/api";
import { latestProposal, loadOfferForAction, notifyOfferUpdate } from "@/lib/offer-service";

export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const { offer, role, otherUserId } = await loadOfferForAction(params.id, user.id);
    const proposal = latestProposal(offer);
    if (proposal.actorRole === role) {
      throw new ApiError("You cannot reject your own latest proposal.", 409);
    }

    const updated = await prisma.purchaseOffer.updateMany({
      where: { id: offer.id, status: { in: ["PENDING", "COUNTERED"] } },
      data: { status: "REJECTED", latestActor: role }
    });
    if (updated.count === 0) throw new ApiError("This offer was already actioned.", 409);

    await notifyOfferUpdate({
      userId: otherUserId,
      title: "Offer declined",
      body: `The negotiation for ${offer.listing.cropName} was declined.`,
      link: role === "FARMER" ? "/dashboard/buyer" : "/dashboard/farmer?tab=offers"
    });

    return ok({ message: "Offer rejected." });
  } catch (error) {
    return handleApiError(error);
  }
}
