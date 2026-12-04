"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Boxes,
  CheckCircle2,
  LayoutDashboard,
  PackageCheck,
  Snowflake,
  UserRound,
  Warehouse
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BookingList, type BookingItem } from "@/components/dashboard/BookingList";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Button, EmptyState, PageLoader, StatCard } from "@/components/ui";
import { useAuth } from "@/components/providers/AuthProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatNumber } from "@/lib/utils";

const TABS = [
  { value: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { value: "requests", label: "Bookings", icon: <Boxes className="h-4 w-4" /> },
  { value: "profile", label: "Facility profile", icon: <UserRound className="h-4 w-4" /> }
];

const VALID_TABS = TABS.map((tab) => tab.value);

export function StorageDashboardClient() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const initialTab = searchParams.get("tab") ?? "overview";
  const [tab, setTab] = useState(VALID_TABS.includes(initialTab) ? initialTab : "overview");
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await apiFetch<{ items: BookingItem[] }>("/api/storage/bookings");
      setBookings(data.items);
    } catch (err) {
      setLoadError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
  }, [user, load]);

  const changeTab = (value: string) => {
    setTab(value);
    const url = value === "overview" ? "/dashboard/storage" : `/dashboard/storage?tab=${value}`;
    window.history.replaceState(null, "", url);
  };

  const stats = useMemo(() => {
    const pending = bookings.filter((booking) => booking.status === "PENDING").length;
    const accepted = bookings.filter((booking) => booking.status === "ACCEPTED").length;
    const active = bookings.filter((booking) => booking.status === "ACTIVE").length;
    const completed = bookings.filter((booking) => booking.status === "COMPLETED").length;
    const storage = bookings.reduce((sum, booking) => sum + (booking.quantityTonnes ?? 0), 0);
    return { pending, accepted, active, completed, storage };
  }, [bookings]);

  if (authLoading || (loading && !loadError)) return <PageLoader label="Opening your storage dashboard…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view your dashboard"
          description="Storage tools are only available to signed-in storage providers."
          action={<Button href="/login?next=/dashboard/storage">Sign in</Button>}
        />
      </div>
    );
  }

  if (user.role !== "STORAGE") {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="This is a storage dashboard"
          description="Your account uses a different role. Open your own dashboard from the account menu."
          action={<Button href="/dashboard">Go to my dashboard</Button>}
        />
      </div>
    );
  }

  const profile = user.storageProfile;

  return (
    <DashboardShell
      eyebrow="Cold storage dashboard"
      title={profile?.facilityName ?? `Welcome, ${user.name.split(" ")[0]}`}
      description="Review farmer storage requests, reserve capacity only when you accept, and release it on completion."
      tabs={TABS.map((item) => ({ ...item, count: item.value === "requests" ? bookings.length : undefined }))}
      tab={tab}
      onTab={changeTab}
      actions={
        <Button variant="harvest" size="sm" href="/storage">
          <Warehouse className="h-4 w-4" /> View public listing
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
            <StatCard label="New requests" value={formatNumber(stats.pending)} hint="Awaiting your decision" icon={<Boxes className="h-4 w-4" />} tone="harvest" />
            <StatCard label="Capacity reserved" value={`${formatNumber(stats.accepted + stats.active)} t`} hint="Accepted + currently stored" icon={<Snowflake className="h-4 w-4" />} tone="white" />
            <StatCard label="Stored now" value={`${formatNumber(stats.active)} t`} hint="Active storage bookings" icon={<Warehouse className="h-4 w-4" />} />
            <StatCard label="Completed" value={formatNumber(stats.completed)} hint="Capacity released back" icon={<PackageCheck className="h-4 w-4" />} tone="white" />
          </div>

          {profile && (
            <div className="grid gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-ink/40">Total capacity</p>
                <p className="font-display text-lg font-semibold text-forest">{formatNumber(profile.capacityTonnes)} tonnes</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-ink/40">Available now</p>
                <p className="font-display text-lg font-semibold text-leaf">{formatNumber(profile.availableTonnes)} tonnes</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-ink/40">Charges</p>
                <p className="font-display text-lg font-semibold text-forest">₹{formatNumber(profile.charges)}/t/month</p>
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-forest">Latest bookings</h2>
                <button type="button" onClick={() => changeTab("requests")} className="text-[11px] font-semibold text-leaf hover:underline">
                  View all
                </button>
              </div>
              <BookingList kind="storage" viewer="STORAGE" items={bookings.slice(0, 3)} onChanged={load} />
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                  <CheckCircle2 className="h-4 w-4 text-leaf" /> Capacity rules
                </h3>
                <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink/55">
                  <li>• Accepting a request reserves the tonnes immediately.</li>
                  <li>• Rejecting is only possible while the request is pending.</li>
                  <li>• Completing a booking returns the tonnes to available capacity.</li>
                  <li>• The server blocks acceptance if available capacity is insufficient.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-harvest/40 bg-harvest/10 p-4">
                <h3 className="text-sm font-semibold text-[#6b5000]">Inspect before storing</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/60">
                  Confirm grading, packaging, insurance and handling terms with the farmer before the produce arrives.
                  The platform does not insure stored goods.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "requests" && <BookingList kind="storage" viewer="STORAGE" items={bookings} onChanged={load} />}
      {tab === "profile" && <ProfileForm onSaved={load} />}
    </DashboardShell>
  );
}
