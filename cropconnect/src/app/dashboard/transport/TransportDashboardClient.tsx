"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  Truck,
  UserRound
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
  { value: "requests", label: "Requests", icon: <Truck className="h-4 w-4" /> },
  { value: "profile", label: "Vehicle profile", icon: <UserRound className="h-4 w-4" /> }
];

const VALID_TABS = TABS.map((tab) => tab.value);

export function TransportDashboardClient() {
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
      const data = await apiFetch<{ items: BookingItem[] }>("/api/transport/bookings");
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
    const url = value === "overview" ? "/dashboard/transport" : `/dashboard/transport?tab=${value}`;
    window.history.replaceState(null, "", url);
  };

  const stats = useMemo(() => {
    const pending = bookings.filter((booking) => booking.status === "PENDING").length;
    const accepted = bookings.filter((booking) => booking.status === "ACCEPTED").length;
    const inTransit = bookings.filter((booking) => booking.status === "IN_TRANSIT").length;
    const delivered = bookings.filter((booking) => ["DELIVERED", "COMPLETED"].includes(booking.status)).length;
    return { pending, accepted, inTransit, delivered };
  }, [bookings]);

  if (authLoading || (loading && !loadError)) return <PageLoader label="Opening your transport dashboard…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view your dashboard"
          description="Transport tools are only available to signed-in transport providers."
          action={<Button href="/login?next=/dashboard/transport">Sign in</Button>}
        />
      </div>
    );
  }

  if (user.role !== "TRANSPORT") {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="This is a transport dashboard"
          description="Your account uses a different role. Open your own dashboard from the account menu."
          action={<Button href="/dashboard">Go to my dashboard</Button>}
        />
      </div>
    );
  }

  return (
    <DashboardShell
      eyebrow="Transport dashboard"
      title={`Namaskara, ${user.name.split(" ")[0]}`}
      description="Accept pickup requests, coordinate loading, and keep farmers updated as the load moves."
      tabs={TABS.map((item) => ({ ...item, count: item.value === "requests" ? bookings.length : undefined }))}
      tab={tab}
      onTab={changeTab}
      actions={
        <Button variant="harvest" size="sm" href="/transport">
          <MapPin className="h-4 w-4" /> View public listing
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
            <StatCard label="New requests" value={formatNumber(stats.pending)} hint="Waiting for your response" icon={<Truck className="h-4 w-4" />} tone="harvest" />
            <StatCard label="Accepted pickups" value={formatNumber(stats.accepted)} hint="Ready to load" icon={<CheckCircle2 className="h-4 w-4" />} tone="white" />
            <StatCard label="In transit" value={formatNumber(stats.inTransit)} hint="On the road now" icon={<MapPin className="h-4 w-4" />} />
            <StatCard label="Delivered" value={formatNumber(stats.delivered)} hint="Delivered or completed" icon={<PackageCheck className="h-4 w-4" />} tone="white" />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-forest">Latest requests</h2>
                <button type="button" onClick={() => changeTab("requests")} className="text-[11px] font-semibold text-leaf hover:underline">
                  View all
                </button>
              </div>
              <BookingList kind="transport" viewer="TRANSPORT" items={bookings.slice(0, 3)} onChanged={load} />
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
                <h3 className="text-sm font-semibold text-forest">How bookings work</h3>
                <ol className="mt-2 space-y-2 text-[11px] leading-relaxed text-ink/55">
                  <li><span className="font-semibold text-forest">1.</span> A farmer sends pickup, drop-off, date and quantity.</li>
                  <li><span className="font-semibold text-forest">2.</span> You accept or reject. The farmer sees the status change.</li>
                  <li><span className="font-semibold text-forest">3.</span> Mark in transit after loading, then delivered on arrival.</li>
                </ol>
                <p className="mt-3 rounded-lg bg-mist/60 px-3 py-2 text-[10px] text-forest/65">
                  Charges on your profile are indicative. Confirm the final fare with the farmer outside the app.
                </p>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-canvas/70 p-4">
                <h3 className="text-sm font-semibold text-forest">Keep your listing accurate</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/55">
                  Vehicle type, capacity and service area are shown publicly. Update them from the vehicle profile tab
                  when availability changes.
                </p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => changeTab("profile")}>
                  Edit vehicle profile
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "requests" && <BookingList kind="transport" viewer="TRANSPORT" items={bookings} onChanged={load} />}
      {tab === "profile" && <ProfileForm onSaved={load} />}
    </DashboardShell>
  );
}
