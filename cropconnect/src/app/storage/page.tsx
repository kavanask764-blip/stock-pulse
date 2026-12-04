"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Snowflake,
  Thermometer,
  Warehouse
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Badge, Button, EmptyState, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR, formatNumber } from "@/lib/utils";
import { CROP_CATALOG } from "@/lib/crop-catalog";

type Facility = {
  id: string;
  userId: string;
  facilityName: string;
  ownerName: string;
  location: string;
  district: string;
  state: string;
  capacityTonnes: number;
  availableTonnes: number;
  cropTypes: string;
  temperatureRange: string;
  charges: number;
  facilityPhoto: string | null;
  available: boolean;
  user: { id: string; name: string };
};

const CROP_GROUPS = ["Vegetables", "Fruits", "Grains", "Pulses"];

export default function StoragePage() {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [crop, setCrop] = useState("");
  const [district, setDistrict] = useState("");
  const [selected, setSelected] = useState<Facility | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (debounced) params.set("q", debounced);
    if (crop) params.set("crop", crop);
    if (district) params.set("district", district);
    apiFetch<{ items: Facility[] }>(`/api/storage?${params.toString()}`)
      .then((data) => {
        if (!cancelled) setFacilities(data.items);
      })
      .catch(() => {
        if (!cancelled) setFacilities([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, crop, district]);

  const districts = useMemo(
    () => [...new Set(facilities.map((facility) => facility.district))].sort(),
    [facilities]
  );

  return (
    <>
      <PageHero
        eyebrow="Cold storage"
        title="Hold the harvest until the price is right"
        description="Compare cold rooms, grain vaults and dry warehouses. See temperature range, available capacity and monthly charges before you book."
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/storage", label: "Storage" }
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="leaf" className="bg-white/95">Live capacity</Badge>
          <Badge tone="harvest" className="bg-white/95">₹/tonne/month</Badge>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Thermometer, title: "Match the temperature", body: "Choose chilled rooms for produce or dry vaults for grains and pulses." },
            { icon: Boxes, title: "Check real capacity", body: "Available tonnes update when a provider accepts a booking." },
            { icon: Snowflake, title: "Reduce distress selling", body: "Store short-term instead of accepting a low price at peak arrival." }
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

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-card lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/40" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search facility or location"
              className="pl-9"
              aria-label="Search storage facilities"
            />
          </div>
          <Select value={crop} onChange={(event) => setCrop(event.target.value)} className="lg:w-48" aria-label="Filter by crop group">
            <option value="">All crop types</option>
            {CROP_GROUPS.map((group) => (
              <option key={group} value={group}>{group}</option>
            ))}
          </Select>
          <Select value={district} onChange={(event) => setDistrict(event.target.value)} className="lg:w-48" aria-label="Filter by district">
            <option value="">All districts</option>
            {districts.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </Select>
          <p className="shrink-0 text-[11px] text-ink/45">{facilities.length} facilit{facilities.length === 1 ? "y" : "ies"}</p>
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
        ) : facilities.length === 0 ? (
          <EmptyState
            title="No storage facilities match"
            description="Clear the crop or district filter to see all available warehouses."
            className="mt-6"
            action={<Button variant="secondary" onClick={() => { setSearch(""); setCrop(""); setDistrict(""); }}>Clear filters</Button>}
          />
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {facilities.map((facility) => {
              const used = Math.max(0, facility.capacityTonnes - facility.availableTonnes);
              const pct = facility.capacityTonnes ? Math.min(100, Math.round((used / facility.capacityTonnes) * 100)) : 0;
              return (
                <article key={facility.id} className="group flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                    <SmartImage src={facility.facilityPhoto} alt={facility.facilityName} className="transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <Badge tone="leaf" className="bg-white/95">Available</Badge>
                      <Badge tone="mist" className="bg-white/95">{facility.temperatureRange}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-display text-lg font-semibold text-forest">{facility.facilityName}</h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
                      <MapPin className="h-3 w-3" /> {facility.location}, {facility.district}
                    </p>
                    <p className="mt-2 text-[11px] text-ink/50">
                      Suitable for <span className="font-medium text-forest">{facility.cropTypes}</span>
                    </p>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[10px] text-ink/45">
                        <span>{formatNumber(facility.availableTonnes)} t free</span>
                        <span>{formatNumber(facility.capacityTonnes)} t total</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist">
                        <div className="h-full rounded-full bg-forest/70" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl bg-canvas px-3 py-2">
                      <span className="text-[10px] uppercase tracking-wide text-ink/40">Charges</span>
                      <span className="text-sm font-bold text-forest">
                        {formatINR(facility.charges)}
                        <span className="text-[10px] font-medium text-ink/40">/t/month</span>
                      </span>
                    </div>

                    <Button size="sm" full className="mt-3" onClick={() => setSelected(facility)}>
                      Request storage <ArrowRight className="h-4 w-4" />
                    </Button>
                    {!user && (
                      <p className="mt-2 text-center text-[10px] text-ink/40">
                        <Link href="/login?next=/storage" className="font-semibold text-leaf hover:underline">Sign in</Link> as a farmer to book.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-card sm:grid-cols-3">
          <div className="flex gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Capacity is reserved on acceptance</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">A provider confirms the booking before the available tonnes are reduced.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Warehouse className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Inspect before you store</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">Visit the facility and agree on grading, insurance and handling terms.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <BadgeCheck className="h-5 w-5 shrink-0 text-leaf" />
            <div>
              <p className="text-xs font-semibold text-forest">Attach to an order</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/50">Book from the farmer dashboard to link storage with an accepted order.</p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Request ${selected.facilityName}` : "Request storage"}
        description={selected ? `${selected.location} · ${selected.temperatureRange} · ${formatINR(selected.charges)}/tonne/month` : undefined}
      >
        {selected && (
          <StorageRequestForm
            facility={selected}
            canBook={user?.role === "FARMER"}
            signedIn={Boolean(user)}
            onDone={() => setSelected(null)}
          />
        )}
      </Modal>
    </>
  );
}

function StorageRequestForm({
  facility,
  canBook,
  signedIn,
  onDone
}: {
  facility: Facility;
  canBook: boolean;
  signedIn: boolean;
  onDone: () => void;
}) {
  const { success, error } = useToast();
  const [cropName, setCropName] = useState(CROP_CATALOG[0].name);
  const [quantityTonnes, setQuantityTonnes] = useState("1");
  const [fromDate, setFromDate] = useState(() => new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date(Date.now() + 32 * 86400000).toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (Number(quantityTonnes) > facility.availableTonnes) {
      setFormError(`Only ${facility.availableTonnes} tonnes are currently available.`);
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/storage", {
        method: "POST",
        body: JSON.stringify({
          storageId: facility.id,
          cropName,
          quantityTonnes: Number(quantityTonnes),
          fromDate: new Date(fromDate).toISOString(),
          toDate: new Date(toDate).toISOString(),
          notes: notes || undefined
        })
      });
      success("Storage request sent. The facility will respond in their dashboard.");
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
        <Warehouse className="mx-auto h-7 w-7 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Sign in as a farmer to request storage</p>
        <p className="mt-1 text-xs text-ink/50">Only farmer accounts can create storage bookings.</p>
        <Button href="/login?next=/storage" className="mt-4" size="sm">Sign in</Button>
      </div>
    );
  }

  if (!canBook) {
    return (
      <div className="rounded-xl border border-dashed border-forest/20 bg-canvas/60 p-6 text-center">
        <Warehouse className="mx-auto h-7 w-7 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Farmer accounts can book storage</p>
        <p className="mt-1 text-xs text-ink/50">You are signed in with a different role. Register a farmer account to request capacity.</p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="rounded-xl bg-leaf/5 p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-leaf" />
        <p className="mt-2 text-sm font-semibold text-forest">Request sent</p>
        <p className="mt-1 text-xs text-ink/55">
          {facility.facilityName} will review your dates and crop. Track the response under Storage in your dashboard.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button href="/dashboard/farmer?tab=storage" size="sm">Open my storage requests</Button>
          <Button variant="ghost" size="sm" onClick={onDone}>Close</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Crop" htmlFor="s-crop" required>
          <Select id="s-crop" value={cropName} onChange={(event) => setCropName(event.target.value)}>
            {CROP_CATALOG.map((crop) => (
              <option key={crop.slug} value={crop.name}>{crop.name}</option>
            ))}
          </Select>
        </Field>
        <Field label={`Quantity (tonnes, max ${facility.availableTonnes})`} htmlFor="s-qty" required>
          <Input
            id="s-qty"
            type="number"
            min="0.1"
            max={facility.availableTonnes}
            step="0.1"
            value={quantityTonnes}
            onChange={(event) => setQuantityTonnes(event.target.value)}
            required
          />
        </Field>
        <Field label="Move-in date" htmlFor="s-from" required>
          <Input
            id="s-from"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            required
          />
        </Field>
        <Field label="Move-out date" htmlFor="s-to" required>
          <Input
            id="s-to"
            type="date"
            min={fromDate}
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            required
          />
        </Field>
      </div>
      <Field label="Notes (optional)" htmlFor="s-notes" hint="Packaging, grading, insurance or handling needs.">
        <Textarea id="s-notes" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} />
      </Field>
      <p className="rounded-xl bg-mist/60 px-3 py-2 text-[11px] leading-relaxed text-forest/70">
        Charges shown are indicative at {formatINR(facility.charges)}/tonne/month. The facility confirms final terms before
        capacity is reserved. Storage is only confirmed after the provider accepts.
      </p>
      {formError && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>}
      <Button type="submit" full loading={busy}>Send storage request</Button>
    </form>
  );
}
