import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api";
import { notifyUser } from "@/lib/notifications";

export function makeReference() {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `CC-${y}${m}${d}-${random}`;
}

export async function loadOfferForAction(offerId: string, userId: string) {
  const offer = await prisma.purchaseOffer.findUnique({
    where: { id: offerId },
    include: {
      listing: { select: { id: true, cropName: true, unit: true, imageUrl: true, quantity: true } },
      buyer: { select: { id: true, name: true, phone: true } },
      farmer: { select: { id: true, name: true, phone: true } },
      counters: { orderBy: { createdAt: "asc" } }
    }
  });
  if (!offer) throw new ApiError("Offer not found.", 404);
  if (offer.buyerId !== userId && offer.farmerId !== userId) {
    throw new ApiError("You do not have access to this offer.", 403);
  }
  if (!["PENDING", "COUNTERED"].includes(offer.status)) {
    throw new ApiError("This negotiation is already closed.", 409);
  }
  const role = offer.buyerId === userId ? "BUYER" : "FARMER";
  const otherUserId = role === "BUYER" ? offer.farmerId : offer.buyerId;
  return { offer, role, otherUserId };
}

export function latestProposal(offer: {
  offeredPrice: number;
  quantity: number;
  counters: Array<{ price: number; quantity: number; actorRole: string }>;
}) {
  const last = offer.counters[offer.counters.length - 1];
  if (!last) return { price: offer.offeredPrice, quantity: offer.quantity, actorRole: "BUYER" as const };
  return { price: last.price, quantity: last.quantity, actorRole: last.actorRole as "BUYER" | "FARMER" };
}

export async function notifyOfferUpdate(input: {
  userId: string;
  title: string;
  body: string;
  link: string;
}) {
  await notifyUser({ ...input, type: "OFFER" });
}
