"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, HandCoins, MessageSquareQuote, XCircle } from "lucide-react";
import { Badge, Button, Field, Input, Modal, StatusBadge, Textarea } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatDate, formatINR, formatNumber, timeAgo } from "@/lib/utils";
import type { Offer } from "@/types";

export function OfferCard({
  offer,
  role,
  onChanged
}: {
  offer: Offer;
  role: "FARMER" | "BUYER";
  onChanged: () => void;
}) {
  const { success, error } = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "reject" | "counter" | null>(null);
  const [counterOpen, setCounterOpen] = useState(false);
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState("");

  const lastCounter = offer.counters[offer.counters.length - 1];
  const latestPrice = lastCounter ? lastCounter.price : offer.offeredPrice;
  const latestQuantity = lastCounter ? lastCounter.quantity : offer.quantity;
  const latestActor = lastCounter ? lastCounter.actorRole : "BUYER";
  const isOpen = ["PENDING", "COUNTERED"].includes(offer.status);
  const awaitingOther = isOpen && latestActor === role;
  const counterpartLabel =
    role === "FARMER"
      ? offer.buyer?.buyerProfile?.businessName || offer.buyer?.name || "Buyer"
      : offer.farmer?.name || "Farmer";

  const accept = async () => {
    if (!window.confirm(`Accept ${formatINR(latestPrice)}/kg for ${formatNumber(latestQuantity)} ${offer.listing?.unit ?? "kg"}? This creates an order and reveals contact details.`)) return;
    setBusy("accept");
    try {
      const data = await apiFetch<{ order: { id: string } }>(`/api/offers/${offer.id}/accept`, { method: "POST" });
      success("Offer accepted. Contact details are now visible in the order.");
      router.push(`/orders/${data.order.id}`);
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    if (!window.confirm("Decline this negotiation? This cannot be undone.")) return;
    setBusy("reject");
    try {
      await apiFetch(`/api/offers/${offer.id}/reject`, { method: "POST" });
      success("Offer declined.");
      onChanged();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusy(null);
    }
  };

  const openCounter = () => {
    setPrice(String(latestPrice));
    setQuantity(String(latestQuantity));
    setMessage("");
    setCounterOpen(true);
  };

  const submitCounter = async () => {
    setBusy("counter");
    try {
      await apiFetch(`/api/offers/${offer.id}/counter`, {
        method: "POST",
        body: JSON.stringify({ price: Number(price), quantity: Number(quantity), message })
      });
      success("Counter offer sent.");
      setCounterOpen(false);
      onChanged();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-forest/5 p-4 sm:flex-row sm:items-start">
        <Link
          href={`/marketplace/${offer.listingId}`}
          className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-mist"
        >
          <SmartImage src={offer.listing?.imageUrl} alt={offer.listing?.cropName ?? "Crop"} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/marketplace/${offer.listingId}`} className="font-display text-base font-semibold text-forest hover:underline">
              {offer.listing?.cropName ?? "Crop offer"}
            </Link>
            <StatusBadge status={offer.status} />
            {offer.order && (
              <Badge tone="leaf">
                Order {offer.order.reference}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-ink/55">
            {role === "FARMER" ? "From" : "To"} <span className="font-semibold text-forest">{counterpartLabel}</span>
            {role === "BUYER" && offer.farmer?.farmerProfile
              ? ` · ${offer.farmer.farmerProfile.village}, ${offer.farmer.farmerProfile.district}`
              : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="mist">{formatNumber(latestQuantity)} {offer.listing?.unit ?? "kg"}</Badge>
            <Badge tone="harvest">{formatINR(latestPrice)}/kg</Badge>
            <Badge tone="gray">Started {timeAgo(offer.createdAt)}</Badge>
            {offer.preferredDate && <Badge tone="gray">Needed {formatDate(offer.preferredDate)}</Badge>}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Latest proposal</p>
          <p className="font-display text-xl font-bold text-forest">{formatINR(latestPrice)}</p>
          <p className="text-[10px] text-ink/45">per kg · by {latestActor.toLowerCase()}</p>
        </div>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-forest/60">
            <MessageSquareQuote className="h-3.5 w-3.5" /> Negotiation history
          </p>
          <div className="space-y-2">
            <Bubble
              actor="Buyer"
              price={offer.offeredPrice}
              quantity={offer.quantity}
              unit={offer.listing?.unit ?? "kg"}
              message={offer.message}
              time={offer.createdAt}
            />
            {offer.counters.map((counter) => (
              <Bubble
                key={counter.id}
                actor={counter.actorRole === "FARMER" ? "Farmer" : "Buyer"}
                price={counter.price}
                quantity={counter.quantity}
                unit={offer.listing?.unit ?? "kg"}
                message={counter.message}
                time={counter.createdAt}
                highlight
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl bg-canvas/70 p-3">
          <div className="space-y-1.5 text-xs text-ink/60">
            <p>
              Delivery: <span className="font-medium text-forest">{offer.deliveryLocation}</span>
            </p>
            <p>
              Contact preference:{" "}
              <span className="font-medium text-forest">{offer.contactPreference === "PHONE" ? "Phone call" : "In-app chat"}</span>
            </p>
            <p>
              Estimated value:{" "}
              <span className="font-semibold text-forest">{formatINR(latestPrice * latestQuantity)}</span>
            </p>
          </div>

          {offer.order ? (
            <Button href={`/orders/${offer.order.id}`} variant="secondary" size="sm">
              Open order <ArrowRight className="h-4 w-4" />
            </Button>
          ) : isOpen ? (
            awaitingOther ? (
              <p className="rounded-xl border border-dashed border-forest/20 bg-white px-3 py-2.5 text-center text-xs text-ink/50">
                Waiting for the {role === "FARMER" ? "buyer" : "farmer"} to respond.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" onClick={accept} loading={busy === "accept"} disabled={busy !== null}>
                  <CheckCircle2 className="h-4 w-4" /> Accept
                </Button>
                <Button size="sm" variant="secondary" onClick={openCounter} disabled={busy !== null}>
                  <HandCoins className="h-4 w-4" /> Counter
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={reject}
                  loading={busy === "reject"}
                  disabled={busy !== null}
                  className="col-span-2 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="h-4 w-4" /> Decline
                </Button>
              </div>
            )
          ) : (
            <p className="rounded-xl bg-white px-3 py-2.5 text-center text-xs text-ink/50">
              This negotiation is {offer.status.toLowerCase()}.
            </p>
          )}
        </div>
      </div>

      <Modal
        open={counterOpen}
        onClose={() => setCounterOpen(false)}
        title={`Counter offer — ${offer.listing?.cropName ?? "crop"}`}
        description="Ask for a different price or quantity. The other party must accept before an order is created."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCounterOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={submitCounter} loading={busy === "counter"} disabled={!price || !quantity}>
              Send counter
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹ per kg)" htmlFor={`price-${offer.id}`} required>
              <Input
                id={`price-${offer.id}`}
                type="number"
                min="0.5"
                step="0.5"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </Field>
            <Field label={`Quantity (${offer.listing?.unit ?? "kg"})`} htmlFor={`qty-${offer.id}`} required>
              <Input
                id={`qty-${offer.id}`}
                type="number"
                min="1"
                step="0.5"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Message (optional)" htmlFor={`msg-${offer.id}`} hint="Explain grading, packing, delivery window or payment terms.">
            <Textarea
              id={`msg-${offer.id}`}
              rows={3}
              maxLength={800}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="e.g. I can do ₹22/kg if you collect from the farm gate."
            />
          </Field>
          <p className="rounded-xl bg-mist/60 px-3 py-2 text-[11px] leading-relaxed text-forest/70">
            Countering does not reveal either party&apos;s phone number. Contact details unlock only when the offer is accepted.
          </p>
        </div>
      </Modal>
    </article>
  );
}

function Bubble({
  actor,
  price,
  quantity,
  unit,
  message,
  time,
  highlight = false
}: {
  actor: string;
  price: number;
  quantity: number;
  unit: string;
  message: string | null;
  time: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl border px-3 py-2 ${highlight ? "border-leaf/20 bg-leaf/5" : "border-forest/10 bg-white"}`}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-forest">{actor}</span>
        <span className="text-ink/35">{timeAgo(time)}</span>
      </div>
      <p className="mt-0.5 text-xs text-ink/70">
        <span className="font-semibold text-forest">{formatINR(price)}/kg</span> for {formatNumber(quantity)} {unit}
      </p>
      {message && <p className="mt-1 text-[11px] leading-snug text-ink/55">“{message}”</p>}
    </div>
  );
}
