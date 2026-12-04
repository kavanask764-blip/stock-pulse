"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Package,
  Phone,
  Truck,
  Warehouse,
  XCircle
} from "lucide-react";
import { Badge, Button, EmptyState, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";

export type BookingItem = {
  id: string;
  status: string;
  createdAt: string;
  notes?: string | null;
  farmerId?: string;
  farmer?: { id: string; name: string; phone?: string };
  order?: { id: string; reference: string } | null;
  pickup?: string;
  dropoff?: string;
  scheduledAt?: string;
  quantity?: string;
  cropName?: string;
  quantityTonnes?: number;
  fromDate?: string;
  toDate?: string;
  provider?: {
    id?: string;
    vehicleType?: string;
    charges?: number;
    user?: { name: string; phone?: string };
  };
  storage?: {
    id?: string;
    facilityName?: string;
    location?: string;
    district?: string;
    charges?: number;
    user?: { name: string };
  };
};

type Viewer = "FARMER" | "TRANSPORT" | "STORAGE";

const ACTIONS: Record<Viewer, (status: string) => Array<{ label: string; next: string; tone?: "danger" }>> = {
  FARMER: (status) =>
    ["PENDING", "ACCEPTED", "ACTIVE"].includes(status)
      ? [{ label: "Cancel request", next: "CANCELLED", tone: "danger" }]
      : [],
  TRANSPORT: (status) => {
    if (status === "PENDING") {
      return [
        { label: "Accept", next: "ACCEPTED" },
        { label: "Reject", next: "REJECTED", tone: "danger" }
      ];
    }
    if (status === "ACCEPTED") return [{ label: "Mark in transit", next: "IN_TRANSIT" }];
    if (status === "IN_TRANSIT") return [{ label: "Mark delivered", next: "DELIVERED" }];
    if (status === "DELIVERED") return [{ label: "Complete booking", next: "COMPLETED" }];
    return [];
  },
  STORAGE: (status) => {
    if (status === "PENDING") {
      return [
        { label: "Accept booking", next: "ACCEPTED" },
        { label: "Reject", next: "REJECTED", tone: "danger" }
      ];
    }
    if (status === "ACCEPTED") return [{ label: "Mark stored", next: "ACTIVE" }];
    if (status === "ACTIVE") return [{ label: "Complete booking", next: "COMPLETED" }];
    return [];
  }
};

export function BookingList({
  kind,
  viewer,
  items,
  onChanged
}: {
  kind: "transport" | "storage";
  viewer: Viewer;
  items: BookingItem[];
  onChanged: () => void;
}) {
  const { success, error } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const update = async (id: string, status: string) => {
    const confirmations: Record<string, string> = {
      CANCELLED: "Cancel this request? This cannot be undone.",
      REJECTED: "Reject this request? This cannot be undone.",
      COMPLETED: "Mark this booking complete? Make sure the service has finished."
    };
    if (confirmations[status] && !window.confirm(confirmations[status])) return;
    setBusyId(id);
    try {
      await apiFetch(`/api/${kind}/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      success(`Booking updated to ${status.toLowerCase().replace(/_/g, " ")}.`);
      onChanged();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  if (!items.length) {
    return (
      <EmptyState
        title={kind === "transport" ? "No transport requests yet" : "No storage requests yet"}
        description={
          viewer === "FARMER"
            ? `Book ${kind === "transport" ? "a truck" : "storage capacity"} from the public ${kind} page. Requests will appear here.`
            : "New farmer requests will appear here as soon as they are created."
        }
        icon={kind === "transport" ? <Truck className="h-6 w-6" /> : <Warehouse className="h-6 w-6" />}
        action={
          viewer === "FARMER" ? (
            <Button href={`/${kind}`} variant="secondary">
              Find {kind === "transport" ? "transport" : "storage"} <ArrowRight className="h-4 w-4" />
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {items.map((booking) => {
        const actions = ACTIONS[viewer](booking.status);
        const counterpart =
          viewer === "FARMER"
            ? kind === "transport"
              ? booking.provider?.user?.name
              : booking.storage?.user?.name
            : booking.farmer?.name;
        const phone = viewer === "FARMER" ? undefined : booking.farmer?.phone;
        const dialable = phone && /^[6-9]\d{9}$/.test(phone);

        return (
          <article key={booking.id} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-semibold text-forest">
                    {kind === "transport"
                      ? `${booking.pickup ?? "Pickup"} → ${booking.dropoff ?? "Drop-off"}`
                      : `${booking.cropName ?? "Crop"} · ${booking.storage?.facilityName ?? "Storage"}`}
                  </p>
                  <StatusBadge status={booking.status} />
                  {booking.order && <Badge tone="blue">Order {booking.order.reference}</Badge>}
                </div>
                <p className="mt-1 text-xs text-ink/55">
                  {viewer === "FARMER" ? "Provider" : "Farmer"}:{" "}
                  <span className="font-semibold text-forest">{counterpart ?? "—"}</span>
                  {kind === "storage" && booking.storage?.location
                    ? ` · ${booking.storage.location}, ${booking.storage.district ?? ""}`
                    : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {kind === "transport" ? (
                    <>
                      <Badge tone="mist">
                        <CalendarDays className="h-3 w-3" /> {formatDate(booking.scheduledAt)}
                      </Badge>
                      <Badge tone="gray">
                        <Package className="h-3 w-3" /> {booking.quantity}
                      </Badge>
                      {booking.provider?.vehicleType && <Badge tone="leaf">{booking.provider.vehicleType}</Badge>}
                    </>
                  ) : (
                    <>
                      <Badge tone="mist">
                        <CalendarDays className="h-3 w-3" /> {formatDate(booking.fromDate)} → {formatDate(booking.toDate)}
                      </Badge>
                      <Badge tone="gray">{formatNumber(booking.quantityTonnes ?? 0)} tonnes</Badge>
                      {typeof booking.storage?.charges === "number" && (
                        <Badge tone="leaf">{formatINR(booking.storage.charges)}/t/month</Badge>
                      )}
                    </>
                  )}
                  {typeof booking.provider?.charges === "number" && (
                    <Badge tone="harvest">{formatINR(booking.provider.charges)}/km indicative</Badge>
                  )}
                </div>
                {booking.notes && (
                  <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[11px] leading-relaxed text-ink/55">
                    {booking.notes}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                {dialable && (
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-forest/15 px-2.5 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-mist"
                  >
                    <Phone className="h-3 w-3" /> Call farmer
                  </a>
                )}
                {actions.map((action) => (
                  <Button
                    key={action.next}
                    size="sm"
                    variant={action.tone === "danger" ? "ghost" : "secondary"}
                    className={action.tone === "danger" ? "text-red-600 hover:bg-red-50" : ""}
                    loading={busyId === booking.id}
                    disabled={busyId !== null}
                    onClick={() => update(booking.id, action.next)}
                  >
                    {action.tone === "danger" ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    {action.label}
                  </Button>
                ))}
                {booking.order && (
                  <Link
                    href={`/orders/${booking.order.id}`}
                    className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-leaf hover:underline"
                  >
                    Open order <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        );
      })}
      <p className="text-center text-[10px] text-ink/35">
        Charges shown are indicative. Final fares and storage terms are confirmed directly between the parties.
      </p>
    </div>
  );
}
