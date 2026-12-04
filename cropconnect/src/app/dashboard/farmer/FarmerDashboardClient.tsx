"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CircleDollarSign,
  HandCoins,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  Sprout,
  Trash2,
  Truck,
  UserRound,
  Warehouse
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OfferCard } from "@/components/dashboard/OfferCard";
import { OrdersList, type OrderSummary } from "@/components/dashboard/OrdersList";
import { BookingList, type BookingItem } from "@/components/dashboard/BookingList";
import { ListingForm } from "@/components/dashboard/ListingForm";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Badge, Button, EmptyState, PageLoader, StatCard, StatusBadge } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR, formatNumber, timeAgo } from "@/lib/utils";
import type { CropListing, Offer } from "@/types";

type Category = { id: string; name: string; slug: string };

const TABS = [
  { value: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { value: "listings", label: "My listings", icon: <Sprout className="h-4 w-4" /> },
  { value: "offers", label: "Offers", icon: <HandCoins className="h-4 w-4" /> },
  { value: "orders", label: "Orders", icon: <Package className="h-4 w-4" /> },
  { value: "transport", label: "Transport", icon: <Truck className="h-4 w-4" /> },
  { value: "storage", label: "Storage", icon: <Warehouse className="h-4 w-4" /> },
  { value: "profile", label: "Profile", icon: <UserRound className="h-4 w-4" /> }
];

const VALID_TABS = TABS.map((tab) => tab.value);

export function FarmerDashboardClient() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { success, error } = useToast();

  const initialTab = searchParams.get("tab") ?? "overview";
  const [tab, setTab] = useState(VALID_TABS.includes(initialTab) ? initialTab : "overview");
  const [listings, setListings] = useState<CropListing[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [transport, setTransport] = useState<BookingItem[]>([]);
  const [storage, setStorage] = useState<BookingItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CropListing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [listingData, offerData, orderData, transportData, storageData] = await Promise.all([
        apiFetch<{ items: CropListing[] }>("/api/crops?mine=1&pageSize=50"),
        apiFetch<{ items: Offer[] }>("/api/offers"),
        apiFetch<{ items: OrderSummary[] }>("/api/orders"),
        apiFetch<{ items: BookingItem[] }>("/api/transport/bookings"),
        apiFetch<{ items: BookingItem[] }>("/api/storage/bookings")
      ]);
      setListings(listingData.items);
      setOffers(offerData.items);
      setOrders(orderData.items);
      setTransport(transportData.items);
      setStorage(storageData.items);
    } catch (err) {
      setLoadError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
    apiFetch<{ items: Category[] }>("/api/categories")
      .then((data) => setCategories(data.items))
      .catch(() => undefined);
  }, [user, load]);

  const changeTab = (value: string) => {
    setTab(value);
    const url = value === "overview" ? "/dashboard/farmer" : `/dashboard/farmer?tab=${value}`;
    window.history.replaceState(null, "", url);
  };

  const counts = useMemo(
    () => ({
      listings: listings.length,
      offers: offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status)).length,
      orders: orders.filter((order) => order.status !== "COMPLETED").length,
      transport: transport.filter((booking) => !["CANCELLED", "REJECTED", "COMPLETED"].includes(booking.status)).length,
      storage: storage.filter((booking) => !["CANCELLED", "REJECTED", "COMPLETED"].includes(booking.status)).length
    }),
    [listings, offers, orders, transport, storage]
  );

  const stats = useMemo(() => {
    const active = listings.filter((listing) => listing.status === "ACTIVE");
    const openOffers = offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status));
    const activeOrders = orders.filter((order) => order.status !== "COMPLETED");
    const completedValue = orders
      .filter((order) => order.status === "COMPLETED")
      .reduce((sum, order) => sum + order.totalAmount, 0);
    const pendingRequests =
      transport.filter((booking) => booking.status === "PENDING").length +
      storage.filter((booking) => booking.status === "PENDING").length;
    return { activeListings: active.length, openOffers: openOffers.length, activeOrders: activeOrders.length, completedValue, pendingRequests };
  }, [listings, offers, orders, transport, storage]);

  const toggleListing = async (listing: CropListing) => {
    setBusyId(listing.id);
    try {
      await apiFetch(`/api/crops/${listing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          cropName: listing.cropName,
          categoryId: listing.categoryId,
          imageUrl: listing.imageUrl ?? undefined,
          description: listing.description ?? undefined,
          quantity: listing.quantity,
          unit: listing.unit,
          expectedPrice: listing.expectedPrice,
          quality: listing.quality,
          harvestDate: listing.harvestDate,
          village: listing.village,
          district: listing.district,
          state: listing.state,
          pickupLocation: listing.pickupLocation,
          status: listing.status === "PAUSED" ? "ACTIVE" : "PAUSED"
        })
      });
      success(listing.status === "PAUSED" ? "Listing is live again." : "Listing paused. Buyers will no longer see it.");
      await load();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const deleteListing = async (listing: CropListing) => {
    if (!window.confirm(`Delete the ${listing.cropName} listing? This cannot be undone.`)) return;
    setBusyId(listing.id);
    try {
      await apiFetch(`/api/crops/${listing.id}`, { method: "DELETE" });
      success("Listing deleted.");
      await load();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || (loading && !loadError)) return <PageLoader label="Opening your farm dashboard…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view your dashboard"
          description="Farmer tools are only available to signed-in farmer accounts."
          action={<Button href="/login?next=/dashboard/farmer">Sign in</Button>}
        />
      </div>
    );
  }

  if (user.role !== "FARMER") {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="This is a farmer dashboard"
          description="Your account uses a different role. Open your own dashboard from the account menu."
          action={<Button href="/dashboard">Go to my dashboard</Button>}
        />
      </div>
    );
  }

  return (
    <>
      <DashboardShell
        eyebrow="Farmer dashboard"
        title={`Namaskara, ${user.name.split(" ")[0]}`}
        description="Manage your harvest listings, respond to buyer offers, and keep every order moving."
        tabs={TABS.map((item) => ({ ...item, count: counts[item.value as keyof typeof counts] }))}
        tab={tab}
        onTab={changeTab}
        actions={
          <Button variant="harvest" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> List a crop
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
              <StatCard label="Active listings" value={formatNumber(stats.activeListings)} hint={`${listings.length} total listings`} icon={<Sprout className="h-4 w-4" />} tone="white" />
              <StatCard label="Open offers" value={formatNumber(stats.openOffers)} hint="Waiting for your response" icon={<HandCoins className="h-4 w-4" />} />
              <StatCard label="Orders in progress" value={formatNumber(stats.activeOrders)} hint={`${stats.pendingRequests} new service requests`} icon={<Package className="h-4 w-4" />} tone="white" />
              <StatCard label="Completed value" value={formatINR(stats.completedValue)} hint="Across completed demo orders" icon={<CircleDollarSign className="h-4 w-4" />} tone="harvest" />
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-forest">Offers needing a response</h2>
                    <p className="text-[11px] text-ink/45">Accept, counter or decline. Contact stays private until acceptance.</p>
                  </div>
                  <button type="button" onClick={() => changeTab("offers")} className="text-[11px] font-semibold text-leaf hover:underline">
                    View all
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status)).slice(0, 3).map((offer) => {
                    const last = offer.counters[offer.counters.length - 1];
                    const price = last?.price ?? offer.offeredPrice;
                    return (
                      <Link
                        key={offer.id}
                        href="/dashboard/farmer?tab=offers"
                        onClick={() => changeTab("offers")}
                        className="flex items-center gap-3 rounded-xl border border-forest/10 bg-canvas/50 p-2.5 transition hover:border-leaf/30 hover:bg-mist/40"
                      >
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-mist">
                          <SmartImage src={offer.listing?.imageUrl} alt={offer.listing?.cropName ?? "Crop"} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-forest">{offer.listing?.cropName ?? "Crop"} · {offer.buyer?.buyerProfile?.businessName || offer.buyer?.name}</p>
                          <p className="text-[10px] text-ink/45">
                            {formatNumber(last?.quantity ?? offer.quantity)} {offer.listing?.unit ?? "kg"} at {formatINR(price)}/kg · {timeAgo(offer.updatedAt)}
                          </p>
                        </div>
                        <StatusBadge status={offer.status} />
                      </Link>
                    );
                  })}
                  {offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status)).length === 0 && (
                    <p className="rounded-xl border border-dashed border-forest/15 bg-canvas/50 px-4 py-8 text-center text-xs text-ink/45">
                      No open offers right now. New buyer offers will show here.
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
                  <OrdersList orders={orders.slice(0, 3)} role="FARMER" />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Add a new harvest", body: "Publish quantity, grade and asking price.", icon: Plus, action: () => { setEditing(null); setFormOpen(true); } },
                { label: "Browse mandi prices", body: "Compare markets before you negotiate.", icon: CircleDollarSign, href: "/market-prices" },
                { label: "Book transport", body: "Arrange pickup for an accepted order.", icon: Truck, href: "/transport" },
                { label: "Find cold storage", body: "Hold produce until the price improves.", icon: Warehouse, href: "/storage" }
              ].map((item) =>
                item.href ? (
                  <Link key={item.label} href={item.href} className="group rounded-2xl border border-forest/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card">
                    <item.icon className="h-5 w-5 text-leaf" />
                    <p className="mt-2 text-xs font-bold text-forest">{item.label}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-ink/45">{item.body}</p>
                  </Link>
                ) : (
                  <button key={item.label} type="button" onClick={item.action} className="group rounded-2xl border border-forest/10 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-card">
                    <item.icon className="h-5 w-5 text-leaf" />
                    <p className="mt-2 text-xs font-bold text-forest">{item.label}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-ink/45">{item.body}</p>
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {tab === "listings" && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink/55">{listings.length} listing{listings.length === 1 ? "" : "s"} · {stats.activeListings} active</p>
              <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
                <Plus className="h-4 w-4" /> New listing
              </Button>
            </div>
            {listings.length === 0 ? (
              <EmptyState
                title="No crop listings yet"
                description="Publish your first harvest so buyers can make an offer. You can add a real photo and set the asking price."
                icon={<Sprout className="h-6 w-6" />}
                action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}>List a crop</Button>}
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <article key={listing.id} className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
                    <div className="relative aspect-[16/10] bg-mist">
                      <SmartImage src={listing.imageUrl} alt={listing.cropName} />
                      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <StatusBadge status={listing.status} />
                        <Badge tone="harvest" className="bg-white/95">{listing.quality === "A" ? "Grade A" : `Grade ${listing.quality}`}</Badge>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-semibold text-forest">{listing.cropName}</h3>
                          <p className="text-[11px] text-ink/45">{listing.village}, {listing.district}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-base font-bold text-forest">{formatINR(listing.expectedPrice)}</p>
                          <p className="text-[9px] uppercase tracking-wide text-ink/40">per kg</p>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge tone="mist">{formatNumber(listing.quantity)} {listing.unit}</Badge>
                        <Badge tone="gray">{listing._count?.offers ?? 0} offers</Badge>
                        <Badge tone="blue">Listed {timeAgo(listing.createdAt)}</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-forest/10 pt-3">
                        <Button size="sm" variant="secondary" onClick={() => { setEditing(listing); setFormOpen(true); }}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          loading={busyId === listing.id}
                          onClick={() => toggleListing(listing)}
                          disabled={listing.status === "SOLD"}
                        >
                          {listing.status === "PAUSED" ? "Resume" : "Pause"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          loading={busyId === listing.id}
                          onClick={() => deleteListing(listing)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "offers" && (
          <div className="space-y-4">
            <p className="text-sm text-ink/55">
              {counts.offers} open negotiation{counts.offers === 1 ? "" : "s"} · accepting an offer creates an order and reveals contact details to both parties.
            </p>
            {offers.length === 0 ? (
              <EmptyState
                title="No offers yet"
                description="When a buyer makes an offer on one of your listings, it appears here with the full negotiation history."
                icon={<HandCoins className="h-6 w-6" />}
                action={<Button variant="secondary" href="/dashboard/farmer?tab=listings">Review my listings</Button>}
              />
            ) : (
              offers.map((offer) => <OfferCard key={offer.id} offer={offer} role="FARMER" onChanged={load} />)
            )}
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink/55">Accepted offers become orders. Contact details unlock automatically.</p>
              <Badge tone="mist">{orders.length} order{orders.length === 1 ? "" : "s"}</Badge>
            </div>
            <OrdersList orders={orders} role="FARMER" />
          </div>
        )}

        {tab === "transport" && <BookingList kind="transport" viewer="FARMER" items={transport} onChanged={load} />}
        {tab === "storage" && <BookingList kind="storage" viewer="FARMER" items={storage} onChanged={load} />}
        {tab === "profile" && <ProfileForm onSaved={load} />}
      </DashboardShell>

      {formOpen && (
        <ListingForm
          open={formOpen}
          listing={editing}
          categories={categories}
          user={user}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}
    </>
  );
}
