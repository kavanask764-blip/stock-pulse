"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HandCoins, ShieldCheck } from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR, formatNumber } from "@/lib/utils";
import type { CropListing, SessionUser } from "@/types";

export function OfferForm({ listing, user }: { listing: CropListing; user: SessionUser }) {
  const { success, error } = useToast();
  const [quantity, setQuantity] = useState(String(listing.quantity));
  const [price, setPrice] = useState(String(listing.expectedPrice));
  const [deliveryLocation, setDeliveryLocation] = useState(user.buyerProfile?.deliveryLocation ?? "");
  const [preferredDate, setPreferredDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 3);
    return date.toISOString().slice(0, 10);
  });
  const [message, setMessage] = useState("");
  const [contactPreference, setContactPreference] = useState<"CHAT" | "PHONE">("CHAT");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const total = Number(price) * Number(quantity);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!deliveryLocation.trim()) {
      setFormError("Add the delivery location so the farmer can assess the offer.");
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/offers", {
        method: "POST",
        body: JSON.stringify({
          listingId: listing.id,
          quantity: Number(quantity),
          offeredPrice: Number(price),
          deliveryLocation,
          preferredDate: preferredDate ? new Date(preferredDate).toISOString() : undefined,
          message: message || undefined,
          contactPreference
        })
      });
      success("Offer sent to the farmer. Track the response in your dashboard.");
      setSent(true);
    } catch (err) {
      setFormError(formatApiError(err));
      error(formatApiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-leaf/25 bg-leaf/5 p-5 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-leaf" />
        <h3 className="mt-2 font-display text-base font-semibold text-forest">Offer sent</h3>
        <p className="mt-1 text-xs leading-relaxed text-ink/60">
          The farmer can accept, decline or counter. Your phone number stays private until an offer is accepted.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button href="/dashboard/buyer?tab=offers" size="sm">
            Track my offers <ArrowRight className="h-4 w-4" />
          </Button>
          <Button href="/marketplace" variant="ghost" size="sm">
            Keep browsing
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5" id="offer">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-harvest">
          <HandCoins className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold text-forest">Make an offer</h2>
          <p className="text-[11px] text-ink/50">Asking price is {formatINR(listing.expectedPrice)}/kg</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label={`Quantity (${listing.unit})`} htmlFor="offer-qty" required>
          <Input
            id="offer-qty"
            type="number"
            min="0.5"
            max={listing.quantity}
            step="0.5"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            required
          />
        </Field>
        <Field label="Your price (₹/kg)" htmlFor="offer-price" required>
          <Input
            id="offer-price"
            type="number"
            min="0.5"
            step="0.5"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
        </Field>
      </div>

      <Field label="Delivery location" htmlFor="offer-delivery" className="mt-3" required>
        <Input
          id="offer-delivery"
          value={deliveryLocation}
          onChange={(event) => setDeliveryLocation(event.target.value)}
          placeholder="Shop / warehouse address with city and PIN"
          maxLength={200}
          required
        />
      </Field>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Preferred delivery date" htmlFor="offer-date">
          <Input
            id="offer-date"
            type="date"
            value={preferredDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(event) => setPreferredDate(event.target.value)}
          />
        </Field>
        <Field label="Contact preference" htmlFor="offer-contact">
          <Select
            id="offer-contact"
            value={contactPreference}
            onChange={(event) => setContactPreference(event.target.value as "CHAT" | "PHONE")}
          >
            <option value="CHAT">In-app chat first</option>
            <option value="PHONE">Phone call after acceptance</option>
          </Select>
        </Field>
      </div>

      <Field label="Message (optional)" htmlFor="offer-message" className="mt-3">
        <Textarea
          id="offer-message"
          rows={3}
          maxLength={800}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Mention grading, packing, payment terms or collection."
        />
      </Field>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-canvas px-3 py-2.5">
        <span className="text-[11px] text-ink/50">Estimated offer value</span>
        <span className="font-display text-base font-bold text-forest">
          {Number.isFinite(total) ? formatINR(total) : "—"}
        </span>
      </div>

      <p className="mt-2 text-[10px] text-ink/40">
        {formatNumber(listing.quantity)} {listing.unit} available · offer quantity cannot exceed available stock.
      </p>

      {formError && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>
      )}

      <Button type="submit" full loading={busy} className="mt-4">
        Send offer
      </Button>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-leaf" />
        Your phone number is not shared with the farmer until this offer is accepted. You can chat or call after that.
      </p>
      <p className="mt-1.5 text-center text-[10px] text-ink/40">
        Already negotiating? <Link href="/dashboard/buyer?tab=offers" className="font-semibold text-leaf hover:underline">Open your offers</Link>
      </p>
    </form>
  );
}
