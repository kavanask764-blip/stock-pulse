"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Copy,
  HandCoins,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  ShieldCheck,
  Truck,
  UserRound,
  Wallet
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { ChatPanel } from "@/components/orders/ChatPanel";
import { LiveLocationPanel } from "@/components/orders/LiveLocationPanel";
import { StatusTimeline } from "@/components/orders/StatusTimeline";
import { Avatar, Badge, Button, EmptyState, PageLoader, StatusBadge } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { formatDate, formatINR, formatNumber, timeAgo } from "@/lib/utils";
import type { Order } from "@/types";

const ACTOR_RULES: Record<string, "FARMER" | "BUYER" | "BOTH"> = {
  CONTACT_ENABLED: "BOTH",
  TRANSPORT_ARRANGED: "BOTH",
  DISPATCHED: "FARMER",
  DELIVERED: "BUYER",
  COMPLETED: "BOTH"
};

function isDialable(phone: string | null | undefined) {
  return Boolean(phone && /^[6-9]\d{9}$/.test(phone));
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { success, error } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Order>(`/api/orders/${params.id}`);
      setOrder(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (!user) return;
    void load();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 20000);
    return () => clearInterval(interval);
  }, [user, load]);

  const advance = async () => {
    if (!order?.canAdvanceTo) return;
    const next = order.canAdvanceTo;
    if (next === "COMPLETED" && !window.confirm("Mark this order as completed? Both parties will see it as closed.")) return;
    setAdvancing(true);
    try {
      await apiFetch(`/api/orders/${order.id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: next })
      });
      success(`Order updated to ${ORDER_STATUS_LABELS[next as OrderStatus] ?? next}.`);
      await load();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setAdvancing(false);
    }
  };

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      success(`${label} copied.`);
    } catch {
      success("Select and copy the value manually.");
    }
  };

  if (authLoading || (loading && !loadError)) return <PageLoader label="Loading your order…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view this order"
          description="Order details, phone numbers and live location are only available to the two parties."
          action={<Button href={`/login?next=/orders/${params.id}`}>Sign in</Button>}
        />
      </div>
    );
  }

  if (loadError || !order) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Order not available"
          description={loadError ?? "This order does not exist or you do not have access to it."}
          action={<Button href="/dashboard">Back to dashboard</Button>}
        />
      </div>
    );
  }

  const role = order.role ?? (order.farmerId === user.id ? "FARMER" : "BUYER");
  const counterpart = role === "FARMER" ? order.buyer : order.farmer;
  const counterpartName =
    role === "FARMER" ? order.buyer.buyerProfile?.businessName || order.buyer.name : order.farmer.name;
  const next = order.canAdvanceTo;
  const nextRule = next ? ACTOR_RULES[next] : null;
  const canAdvance = Boolean(next && (nextRule === "BOTH" || nextRule === role));
  const waitingOn = nextRule === "FARMER" ? "farmer" : nextRule === "BUYER" ? "buyer" : null;
  const completed = order.status === "COMPLETED";
  const listing = order.listing;

  return (
    <>
      <PageHero
        eyebrow={`Order ${order.reference}`}
        title={`${listing.cropName} · ${formatINR(order.agreedPrice)}/kg`}
        description={`${formatNumber(order.quantity)} ${listing.unit} · ${formatINR(order.totalAmount)} total · ${role === "FARMER" ? "Farmer view" : "Buyer view"}`}
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: role === "FARMER" ? "/dashboard/farmer?tab=orders" : "/dashboard/buyer?tab=orders", label: "My orders" },
          { href: `/orders/${order.id}`, label: order.reference }
        ]}
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <Badge tone="leaf" className="bg-white/95">
            <ShieldCheck className="h-3 w-3" /> Contact enabled
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            className="no-print text-white hover:bg-white/10"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" /> Print summary
          </Button>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <Link href={`/marketplace/${listing.id}`} className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-mist sm:w-32">
                  <SmartImage src={listing.imageUrl} alt={listing.cropName} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-forest">{listing.cropName}</h2>
                    <Badge tone="harvest">Grade {listing.quality}</Badge>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
                    <MapPin className="h-3 w-3" /> {listing.village}, {listing.district}, {listing.state}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <SummaryItem label="Quantity" value={`${formatNumber(order.quantity)} ${listing.unit}`} />
                    <SummaryItem label="Agreed price" value={`${formatINR(order.agreedPrice)}/kg`} />
                    <SummaryItem label="Order value" value={formatINR(order.totalAmount)} />
                    <SummaryItem label="Placed" value={formatDate(order.createdAt)} />
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-2 border-t border-forest/10 pt-3 text-xs text-ink/60 sm:grid-cols-2">
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                  <span>
                    <span className="font-semibold text-forest">Delivery:</span> {order.deliveryLocation}
                  </span>
                </p>
                <p className="flex items-start gap-1.5">
                  <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                  <span>
                    <span className="font-semibold text-forest">Payment:</span> agreed directly between the two parties.
                    CropConnect does not process payments.
                  </span>
                </p>
                {order.offer && (
                  <p className="flex items-start gap-1.5 sm:col-span-2">
                    <HandCoins className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                    <span>
                      <span className="font-semibold text-forest">Negotiation:</span> started at {formatINR(order.offer.offeredPrice)}/kg
                      {order.offer.counters.length > 0
                        ? `, ${order.offer.counters.length} counteroffer${order.offer.counters.length === 1 ? "" : "s"},`
                        : ""}{" "}
                      agreed at {formatINR(order.agreedPrice)}/kg.
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                    <ClipboardList className="h-4 w-4 text-leaf" /> Order progress
                  </h2>
                  <p className="text-[11px] text-ink/45">
                    Both parties can mark shared steps. Dispatch is farmer-only; delivery confirmation is buyer-only.
                  </p>
                </div>
                {order.completedAt && (
                  <Badge tone="leaf">
                    <CheckCircle2 className="h-3 w-3" /> Completed {formatDate(order.completedAt)}
                  </Badge>
                )}
              </div>
              <div className="mt-4">
                <StatusTimeline status={order.status} />
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                <MessageSquare className="h-4 w-4 text-leaf" /> Order chat &amp; consent
              </h2>
              <p className="mt-0.5 text-[11px] text-ink/45">
                Chat is private to the two parties. Live GPS is optional, opt-in and time-limited.
              </p>

              <div className="mt-3 grid gap-4 xl:grid-cols-2">
                <ChatPanel orderId={order.id} />
                <LiveLocationPanel
                  orderId={order.id}
                  viewerRole={role}
                  initialLocation={order.location}
                  orderStatus={order.status}
                />
              </div>
            </div>

            {order.transport && order.transport.length > 0 && (
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                  <Truck className="h-4 w-4 text-leaf" /> Linked transport
                </h2>
                <div className="mt-2 space-y-2">
                  {order.transport.map((booking) => (
                    <div key={booking.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas/70 px-3 py-2">
                      <div>
                        <p className="text-xs font-semibold text-forest">
                          {booking.provider.vehicleType} · {booking.provider.user.name}
                        </p>
                        <p className="text-[10px] text-ink/45">Pickup {formatDate(booking.scheduledAt)}</p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-leaf/25 bg-leaf/5 p-4 shadow-card sm:p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-leaf">
                <BadgeCheck className="h-3.5 w-3.5" /> Contact revealed
              </p>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={counterpart.name} src={counterpart.avatarUrl} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-forest">{counterpartName}</p>
                  <p className="truncate text-[11px] text-ink/50">
                    {role === "FARMER"
                      ? order.buyer.buyerProfile?.businessType ?? "Buyer"
                      : `${order.farmer.farmerProfile?.village ?? "Farmer"}, ${order.farmer.farmerProfile?.district ?? ""}`}
                  </p>
                </div>
              </div>

              <div className="mt-3 rounded-xl bg-white px-3 py-2.5">
                <p className="text-[9px] uppercase tracking-wide text-ink/40">Phone number</p>
                {isDialable(counterpart.phone) ? (
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <a href={`tel:${counterpart.phone}`} className="font-display text-lg font-semibold text-forest hover:underline">
                      {counterpart.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => copy(counterpart.phone, "Phone number")}
                      className="rounded-lg p-1.5 text-ink/40 transition hover:bg-mist hover:text-forest"
                      aria-label="Copy phone number"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs font-medium text-ink/55">
                    Demo account — no dialable number. Register a real account to test calling.
                  </p>
                )}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                {isDialable(counterpart.phone) ? (
                  <a
                    href={`tel:${counterpart.phone}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-forest text-xs font-semibold text-white transition hover:bg-[#123d22]"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                ) : (
                  <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-forest/10 text-xs font-semibold text-forest/40">
                    <Phone className="h-3.5 w-3.5" /> Call
                  </span>
                )}
                <a
                  href="#chat"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-forest/20 bg-white text-xs font-semibold text-forest transition hover:bg-mist"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Chat
                </a>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-ink/45">
                These details are visible only because this order exists. Do not share them outside the trade.
              </p>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Next step</p>
              <p className="mt-1 font-display text-base font-semibold text-forest">
                {next ? ORDER_STATUS_LABELS[next as OrderStatus] ?? next : "Order completed"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
                {completed
                  ? "This order is closed. You can still read the chat history and order summary."
                  : next === "DISPATCHED"
                    ? "Only the farmer can mark the order as dispatched after loading."
                    : next === "DELIVERED"
                      ? "Only the buyer can confirm that the produce was delivered."
                      : "Both parties can advance this shared step once it is done."}
              </p>
              {next && (
                <>
                  {canAdvance ? (
                    <Button full className="mt-3" onClick={advance} loading={advancing}>
                      Mark {ORDER_STATUS_LABELS[next as OrderStatus]?.toLowerCase() ?? next}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <p className="mt-3 rounded-xl border border-dashed border-forest/20 bg-canvas/60 px-3 py-2.5 text-center text-[11px] text-ink/50">
                      Waiting for the {waitingOn ?? "other party"} to update this step.
                    </p>
                  )}
                </>
              )}
              <div className="mt-3 border-t border-forest/10 pt-3">
                <Link
                  href={role === "FARMER" ? "/dashboard/farmer?tab=orders" : "/dashboard/buyer?tab=orders"}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf hover:underline"
                >
                  Back to my orders <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                <UserRound className="h-4 w-4 text-leaf" /> Order parties
              </p>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas/70 px-3 py-2">
                  <span className="text-ink/50">Farmer</span>
                  <span className="font-semibold text-forest">{order.farmer.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas/70 px-3 py-2">
                  <span className="text-ink/50">Buyer</span>
                  <span className="truncate font-semibold text-forest">{order.buyer.buyerProfile?.businessName || order.buyer.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas/70 px-3 py-2">
                  <span className="text-ink/50">Last update</span>
                  <span className="font-medium text-forest">{timeAgo(order.updatedAt)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-harvest/40 bg-harvest/10 p-4">
              <p className="flex items-start gap-2 text-[10px] leading-relaxed text-ink/60">
                <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6b5000]" />
                <span>
                  Keep a record of the agreed price, quantity and delivery terms. This summary is a demonstration order
                  and does not create a legally binding contract.
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-forest/10 bg-canvas/60 px-2.5 py-1.5">
      <p className="text-[9px] uppercase tracking-wide text-ink/40">{label}</p>
      <p className="truncate text-[11px] font-semibold text-forest">{value}</p>
    </div>
  );
}
