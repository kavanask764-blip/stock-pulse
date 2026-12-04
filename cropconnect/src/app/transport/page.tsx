"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Truck
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR } from "@/lib/utils";
import { VEHICLE_TYPES } from "@/lib/constants";

type Provider = {
  id: string;
  userId: string;
  vehicleType: string;
  capacity: string;
  serviceArea: string;
  charges: number;
  vehiclePhoto: string | null;
  available: boolean;
  description: string | null;
  user: { id: string; name: string; createdAt?: string };
};

export default function TransportPage() {
  const { user } = useAuth();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [selected, setSelected] = useState<Provider | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (debounced) params.set("q", debounced);
    if (vehicleType) params.set("vehicleType", vehicleType);
    apiFetch<{ items: Provider[] }>(`/api/transport?${params.toString()}`)
      .then((data) => {
        if (!cancelled) setProviders(data.items);
      })
      .catch(() => {
        if (!cancelled) setProviders([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, vehicleType]);

  const isFarmer = user?.role === "FARMER";

  return (
    <>
      <PageHero
        eyebrow="Transport"
        title="Get the harvest moving, without the runaround"
        description="Find crop-friendly trucks and refrigerated vehicles across Karnataka and beyond. Compare capacity, service area and indicative charges before requesting."
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/transport", label: "Transport" }
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="leaf" className="bg-white/95">Verified partners</Badge>
          <Badge tone="harvest" className="bg-white/95">Transparent ₹/km</Badge>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Search, title: "Compare vehicles", body: "Filter by truck size, refrigerated support and service area." },
            { icon: CalendarDays, title: "Request a pickup", body: "Share the route, date and crop quantity with one form." },
            { icon: Truck, title: "Coordinate delivery", body: "The provider accepts and updates the booking status." }
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-forest">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-forest">{item.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink/55">{item.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-card sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/40" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search provider, service area or vehicle"
              className="pl-9"
              aria-label="Search transport providers"
            />
          </div>
          <Select
            value={vehicleType}
            onChange={(event) => setVehicleType(event.target.value)}
            className="sm:w-60"
            aria-label="Filter by vehicle type"
          >
            <option value="">All vehicle types</option>
            {VEHICLE_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </Select>
          <p className="shrink-0 text-[11px] text-ink/45">{providers.length} provider{providers.length === 1 ? "" : "s"}</p>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
                <div className="skeleton aspect-[16/10] rounded-none" />
                <div className="space-y-3 p-4">
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : providers.length === 0 ? (
          <EmptyState
            title="No transport providers match"
            description="Try a different vehicle type or clear the search."
            className="mt-6"
            action={<Button variant="secondary" onClick={() => { setSearch(""); setVehicleType(""); }}>Clear filters</Button>}
          />
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {providers.map((provider) => (
              <article key={provider.id} className="group flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                  <SmartImage src={provider.vehiclePhoto} alt={provider.vehicleType} className="transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <Badge tone="leaf" className="bg-white/95">Available</Badge>
                    <Badge tone="harvest" className="bg-white/95">{provider.capacity}</Badge>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-leaf">{provider.vehicleType}</p>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-forest">{provider.user.name}</h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
                    <MapPin className="h-3 w-3" /> {provider.serviceArea}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink/55">
                    {provider.description || "Crop transport with loading support and route coordination."}
                  </p>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-canvas px-3 py-2">
                    <span className="text-[10px] uppercase tracking-wide text-ink/40">Indicative rate</span>
                    <span className="text-sm font-bold text-forest">{formatINR(provider.charges)}<span className="text-[10px] font-medium text-ink/40">/km</span></span>
                  </div>
                  <div className="mt-auto flex items-center gap-2 pt-3">
                    <Button size="sm" full onClick={() => setSelected(provider)}>
                      Request transport <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                  {!user && (
                    <p className="mt-2 text-center text-[10px] text-ink/40">
                      <Link href="/login?next=/transport" className="font-semibold text-leaf hover:underline">Sign in</Link> as a farmer to book.
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-card sm:grid-cols-3">
          <div className="flex gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Farmers book, providers confirm</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">Only the farmer and the selected provider can see booking details.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Package className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Charges are indicative</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">Confirm the final fare, loading charges and tolls with the provider.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <BadgeCheck className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Link to an order</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">Book from the farmer dashboard to attach transport to an accepted order.</p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Request ${selected.user.name}` : "Request transport"}
        description={selected ? `${selected.vehicleType} · ${selected.capacity} · ${selected.serviceArea}` : undefined}
      >
        {selected && (
          <TransportRequestForm
            provider={selected}
            canBook={isFarmer}
            signedIn={Boolean(user)}
            onDone={() => setSelected(null)}
          />
        )}
      </Modal>
    </>
  );
}

function TransportRequestForm({
  provider,
  canBook,
  signedIn,
  onDone
}: {
  provider: Provider;
  canBook: boolean;
  signedIn: boolean;
  onDone: () => void;
}) {
  const { success, error } = useToast();
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    return date.toISOString().slice(0, 10);
  });
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await apiFetch("/api/transport", {
        method: "POST",
        body: JSON.stringify({
          providerId: provider.id,
          pickup,
          dropoff,
          scheduledAt: new Date(scheduledAt).toISOString(),
          quantity,
          notes: notes || undefined
        })
      });
      success("Transport request sent. The provider will respond in their dashboard.");
      setSent(true);
    } catch (err) {
      const message = formatApiError(err);
      setFormError(message);
      error(message);
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn) {
    return (
      <div className="rounded-xl border border-dashed border-forest/20 bg-canvas/60 p-6 text-center">
        <Truck className="mx-auto h-7 w-7 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Sign in as a farmer to request transport</p>
        <p className="mt-1 text-xs text-ink/50">Buyers and other roles cannot create transport bookings.</p>
        <Button href="/login?next=/transport" className="mt-4" size="sm">Sign in</Button>
      </div>
    );
  }

  if (!canBook) {
    return (
      <div className="rounded-xl border border-dashed border-forest/20 bg-canvas/60 p-6 text-center">
        <Truck className="mx-auto h-7 w-7 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Farmer accounts can book transport</p>
        <p className="mt-1 text-xs text-ink/50">
          You are signed in with a different role. Register a farmer account to create pickup requests.
        </p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="rounded-xl bg-leaf/5 p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Request sent</p>
        <p className="mt-1 text-xs text-ink/55">
          {provider.user.name} will see your pickup, drop-off and date. Track the status under Transport in your dashboard.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button href="/dashboard/farmer?tab=transport" size="sm">Open my transport requests</Button>
          <Button variant="ghost" size="sm" onClick={onDone}>Close</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Pickup location" htmlFor="t-pickup" required>
          <Input id="t-pickup" value={pickup} onChange={(event) => setPickup(event.target.value)} placeholder="Village / farm gate" required maxLength={200} />
        </Field>
        <Field label="Drop-off location" htmlFor="t-dropoff" required>
          <Input id="t-dropoff" value={dropoff} onChange={(event) => setDropoff(event.target.value)} placeholder="Mandi / warehouse" required maxLength={200} />
        </Field>
        <Field label="Pickup date" htmlFor="t-date" required>
          <Input
            id="t-date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
            required
          />
        </Field>
        <Field label="Crop & quantity" htmlFor="t-qty" required>
          <Input id="t-qty" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="e.g. 20 quintal tomato" required maxLength={100} />
        </Field>
      </div>
      <Field label="Notes (optional)" htmlFor="t-notes" hint="Loading help, tarpaulin, timing, toll preference.">
        <Textarea id="t-notes" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} />
      </Field>
      <p className="rounded-xl bg-mist/60 px-3 py-2 text-[11px] leading-relaxed text-forest/70">
        Indicative rate {formatINR(provider.charges)}/km. Final fare is confirmed by the provider. This request does not
        create a payment or reveal your phone number outside the booking.
      </p>
      {formError && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>}
      <Button type="submit" full loading={busy}>Send transport request</Button>
    </form>
  );
}
