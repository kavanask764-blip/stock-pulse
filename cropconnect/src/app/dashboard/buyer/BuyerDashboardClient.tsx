"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CircleDollarSign,
  HandCoins,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBasket,
  UserRound
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OfferCard } from "@/components/dashboard/OfferCard";
import { OrdersList, type OrderSummary } from "@/components/dashboard/OrdersList";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { CropCard } from "@/components/crops/CropCard";
import { Badge, Button, EmptyState, PageLoader, StatCard, StatusBadge } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR, formatNumber, timeAgo } from "@/lib/utils";
import type { CropListing, Offer } from "@/types";

const TABS = [
  { value: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { value: "offers", label: "My offers", icon: <HandCoins className="h-4 w-4" /> },
  { value: "orders", label: "Orders", icon: <Package className="h-4 w-4" /> },
  { value: "profile", label: "Business profile", icon: <UserRound className="h-4 w-4" /> }
];

const VALID_TABS = TABS.map((tab) => tab.value);

export function BuyerDashboardClient() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const initialTab = searchParams.get("tab") ?? "overview";
  const [tab, setTab] = useState(VALID_TABS.includes(initialTab) ? initialTab : "overview");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [recommended, setRecommended] = useState<CropListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [offerData, orderData] = await Promise.all([
        apiFetch<{ items: Offer[] }>("/api/offers"),
        apiFetch<{ items: OrderSummary[] }>("/api/orders")
      ]);
      setOffers(offerData.items);
      setOrders(orderData.items);
    } catch (err) {
      setLoadError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
    apiFetch<{ items: CropListing[] }>("/api/crops?pageSize=4&sort=recent")
      .then((data) => setRecommended(data.items))
      .catch(() => undefined);
  }, [user, load]);

  const changeTab = (value: string) => {
    setTab(value);
    const url = value === "overview" ? "/dashboard/buyer" : `/dashboard/buyer?tab=${value}`;
    window.history.replaceState(null, "", url);
  };

  const counts = useMemo(
    () => ({
      offers: offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status)).length,
      orders: orders.filter((order) => order.status !== "COMPLETED").length
    }),
    [offers, orders]
  );

  const stats = useMemo(() => {
    const openOffers = offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status));
    const activeOrders = orders.filter((order) => order.status !== "COMPLETED");
    const committed = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const completed = orders.filter((order) => order.status === "COMPLETED").length;
    return { openOffers: openOffers.length, activeOrders: activeOrders.length, committed, completed };
  }, [offers, orders]);

  if (authLoading || (loading && !loadError)) return <PageLoader label="Opening your buyer dashboard…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view your dashboard"
          description="Buyer tools are only available to signed-in buyer accounts."
          action={<Button href="/login?next=/dashboard/buyer">Sign in</Button>}
        />
      </div>
    );
  }

  if (user.role !== "BUYER") {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="This is a buyer dashboard"
          description="Your account uses a different role. Open your own dashboard from the account menu."
          action={<Button href="/dashboard">Go to my dashboard</Button>}
        />
      </div>
    );
  }

  return (
    <DashboardShell
      eyebrow="Buyer dashboard"
      title={`Welcome, ${user.name.split(" ")[0]}`}
      description="Track every offer, negotiation and accepted order. Contact details appear only after a farmer accepts."
      tabs={TABS.map((item) => ({ ...item, count: counts[item.value as keyof typeof counts] }))}
      tab={tab}
      onTab={changeTab}
      actions={
        <Button variant="harvest" size="sm" href="/marketplace">
          <Search className="h-4 w-4" /> Find crops
        </Button>
      }
    >
      {loadError && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <span>{loadError}</span>
          <Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Open offers" value={formatNumber(stats.openOffers)} hint="Awaiting farmer response" icon={<HandCoins className="h-4 w-4" />} tone="white" />
            <StatCard label="Orders in progress" value={formatNumber(stats.activeOrders)} hint="Accepted and moving" icon={<Package className="h-4 w-4" />} />
            <StatCard label="Total order value" value={formatINR(stats.committed)} hint="All accepted demo orders" icon={<CircleDollarSign className="h-4 w-4" />} tone="white" />
            <StatCard label="Completed orders" value={formatNumber(stats.completed)} hint="Delivered and closed" icon={<ShoppingBasket className="h-4 w-4" />} tone="harvest" />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-forest">Offer activity</h2>
                  <p className="text-[11px] text-ink/45">Counters and acceptance appear here in real time.</p>
                </div>
                <button type="button" onClick={() => changeTab("offers")} className="text-[11px] font-semibold text-leaf hover:underline">
                  View all
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {offers.slice(0, 3).map((offer) => {
                  const last = offer.counters[offer.counters.length - 1];
                  const price = last?.price ?? offer.offeredPrice;
                  return (
                    <div key={offer.id} className="flex items-center gap-3 rounded-xl border border-forest/10 bg-canvas/50 p-2.5">
                      <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-mist">
                        <SmartImage src={offer.listing?.imageUrl} alt={offer.listing?.cropName ?? "Crop"} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-forest">{offer.listing?.cropName ?? "Crop"} · {offer.farmer?.name}</p>
                        <p className="text-[10px] text-ink/45">
                          {formatNumber(last?.quantity ?? offer.quantity)} {offer.listing?.unit ?? "kg"} at {formatINR(price)}/kg · {timeAgo(offer.updatedAt)}
                        </p>
                      </div>
                      <StatusBadge status={offer.status} />
                    </div>
                  );
                })}
                {offers.length === 0 && (
                  <p className="rounded-xl border border-dashed border-forest/15 bg-canvas/50 px-4 py-8 text-center text-xs text-ink/45">
                    You have not made an offer yet. Browse the marketplace to start a negotiation.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-forest">Recent orders</h2>
                <button type="button" onClick={() => changeTab("orders")} className="text-[11px] font-semibold text-leaf hover:underline">
                  All orders
                </button>
              </div>
              <div className="mt-3">
                <OrdersList orders={orders.slice(0, 3)} role="BUYER" />
              </div>
            </div>
          </div>

          {recommended.length > 0 && (
            <section>
              <div className="mb-3 flex items-end justify-between gap-2">
                <div>
                  <p className="eyebrow mb-1">Fresh on the marketplace</p>
                  <h2 className="font-display text-lg font-semibold text-forest">New harvests to consider</h2>
                </div>
                <Link href="/marketplace" className="inline-flex items-center gap-1 text-xs font-semibold text-leaf hover:underline">
                  Browse all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {recommended.map((listing) => (
                  <CropCard key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "offers" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink/55">Negotiate directly with farmers. Phone numbers stay hidden until an offer is accepted.</p>
            <Badge tone="mist">{counts.offers} open</Badge>
          </div>
          {offers.length === 0 ? (
            <EmptyState
              title="No offers yet"
              description="Find a crop you like, propose a price and track the farmer's response here."
              icon={<HandCoins className="h-6 w-6" />}
              action={<Button href="/marketplace">Browse marketplace</Button>}
            />
          ) : (
            offers.map((offer) => <OfferCard key={offer.id} offer={offer} role="BUYER" onChanged={load} />)
          )}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <p className="text-sm text-ink/55">
            Accepted orders with contact reveal, order chat and optional farmer live location.
          </p>
          <OrdersList orders={orders} role="BUYER" />
        </div>
      )}

      {tab === "profile" && <ProfileForm onSaved={load} />}
    </DashboardShell>
  );
}
