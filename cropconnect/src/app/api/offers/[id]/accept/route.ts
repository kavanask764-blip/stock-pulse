import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, ok, requireUser } from "@/lib/api";
import { latestProposal, loadOfferForAction, makeReference, notifyOfferUpdate } from "@/lib/offer-service";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(["FARMER", "BUYER"]);
    const { offer, role } = await loadOfferForAction(params.id, user.id);

    const proposal = latestProposal(offer);
    if (proposal.actorRole === role) {
      throw new ApiError("You cannot accept your own latest proposal. Wait for the other party to respond.", 409);
    }
    if (proposal.quantity > offer.listing.quantity) {
      throw new ApiError("The available quantity has changed. Please ask for a fresh offer.", 409);
    }

    const order = await prisma.$transaction(async (tx) => {
      const locked = await tx.purchaseOffer.updateMany({
        where: { id: offer.id, status: { in: ["PENDING", "COUNTERED"] } },
        data: { status: "ACCEPTED", latestActor: role }
      });
      if (locked.count === 0) throw new ApiError("This offer was already actioned.", 409);

      const created = await tx.order.create({
        data: {
          reference: makeReference(),
          offerId: offer.id,
          listingId: offer.listingId,
          farmerId: offer.farmerId,
          buyerId: offer.buyerId,
          quantity: proposal.quantity,
          agreedPrice: proposal.price,
          totalAmount: Math.round(proposal.quantity * proposal.price * 100) / 100,
          deliveryLocation: offer.deliveryLocation,
          status: "ACCEPTED"
        }
      });

      const remaining = Math.max(0, offer.listing.quantity - proposal.quantity);
      await tx.cropListing.update({
        where: { id: offer.listingId },
        data: {
          quantity: remaining,
          status: remaining <= 0 ? "SOLD" : "ACTIVE"
        }
      });

      await tx.message.create({
        data: {
          orderId: created.id,
          senderId: user.id,
          type: "SYSTEM",
          body: `Offer accepted at ${formatINR(proposal.price)}/kg for ${proposal.quantity} ${offer.listing.unit} of ${offer.listing.cropName}. Order ${created.reference} created. Contact details are now enabled.`
        }
      });

      return created;
    });

    await Promise.all([
      notifyOfferUpdate({
        userId: offer.farmerId,
        title: "Order confirmed",
        body: `Offer accepted for ${offer.listing.cropName}. Order ${order.reference} is now active.`,
        link: `/orders/${order.id}`
      }),
      notifyOfferUpdate({
        userId: offer.buyerId,
        title: "Order confirmed",
        body: `Your offer for ${offer.listing.cropName} was accepted. Order ${order.reference} is now active.`,
        link: `/orders/${order.id}`
      })
    ]);

    return ok({ order, agreedPrice: proposal.price, quantity: proposal.quantity });
  } catch (error) {
    return handleApiError(error);
  }
}
