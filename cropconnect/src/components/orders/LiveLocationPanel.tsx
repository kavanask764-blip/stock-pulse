"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Clock, LocateFixed, MapPin, ShieldCheck, Square } from "lucide-react";
import { Badge, Button, Checkbox, Spinner } from "@/components/ui";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatDate, timeAgo } from "@/lib/utils";
import type { FarmerLocation } from "@/types";

const LiveMap = dynamic(() => import("./LiveMap").then((mod) => mod.LiveMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-2xl bg-mist/60 sm:h-80">
      <Spinner />
    </div>
  )
});

type Props = {
  orderId: string;
  viewerRole: "FARMER" | "BUYER";
  initialLocation: FarmerLocation | null;
  orderStatus: string;
};

export function LiveLocationPanel({ orderId, viewerRole, initialLocation, orderStatus }: Props) {
  const { success, error } = useToast();
  const [location, setLocation] = useState<FarmerLocation | null>(initialLocation);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const watchId = useRef<number | null>(null);
  const lastSent = useRef(0);

  const active = Boolean(location?.active) && new Date(location?.expiresAt ?? 0).getTime() > Date.now();
  const completed = orderStatus === "COMPLETED";

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await apiFetch<{ location: FarmerLocation | null }>(`/api/orders/${orderId}/location`);
      setLocation(data.location);
    } catch {
      /* silent: polling will retry */
    } finally {
      setRefreshing(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (viewerRole !== "BUYER") return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 10000);
    return () => clearInterval(interval);
  }, [viewerRole, load]);

  useEffect(() => {
    return () => {
      if (watchId.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  const pushLocation = async (position: GeolocationPosition, method: "POST" | "PUT") => {
    return apiFetch<FarmerLocation>(`/api/orders/${orderId}/location`, {
      method,
      body: JSON.stringify({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy),
        label: "Farmer's shared live location",
        consent: true
      })
    });
  };

  const startSharing = () => {
    if (!consent) {
      error("Tick the consent box before sharing your location.");
      return;
    }
    if (!navigator.geolocation) {
      error("This browser does not support geolocation.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const data = await pushLocation(position, "POST");
          setLocation(data);
          setConsent(false);
          success("Live location shared with the buyer. You can stop at any time.");
          lastSent.current = Date.now();
          watchId.current = navigator.geolocation.watchPosition(
            (next) => {
              setLocation((current) =>
                current
                  ? {
                      ...current,
                      latitude: next.coords.latitude,
                      longitude: next.coords.longitude,
                      accuracy: Math.round(next.coords.accuracy),
                      lastUpdatedAt: new Date().toISOString()
                    }
                  : current
              );
              if (Date.now() - lastSent.current < 15000) return;
              lastSent.current = Date.now();
              void pushLocation(next, "PUT").catch(() => undefined);
            },
            () => undefined,
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
          );
        } catch (err) {
          error(formatApiError(err));
        } finally {
          setBusy(false);
        }
      },
      (geoError) => {
        setBusy(false);
        error(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Location permission was denied. Enable it in your browser to share."
            : "Could not read your location. Move to an open area and try again."
        );
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
    );
  };

  const stopSharing = async () => {
    setBusy(true);
    try {
      const data = await apiFetch<FarmerLocation>(`/api/orders/${orderId}/location`, { method: "DELETE" });
      setLocation(data);
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      success("Location sharing stopped.");
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (viewerRole === "BUYER") {
    return (
      <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-forest">Farmer&apos;s live location</h2>
            <p className="mt-0.5 text-xs text-ink/50">
              Shared voluntarily for this order only. Refreshes every 10 seconds.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={active ? "leaf" : "gray"}>{active ? "Sharing now" : "Not sharing"}</Badge>
            <button
              type="button"
              onClick={load}
              className="rounded-lg border border-forest/15 px-2 py-1 text-[10px] font-semibold text-forest transition hover:bg-mist disabled:opacity-50"
              disabled={refreshing}
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {active && location ? (
          <div className="mt-4 space-y-3">
            <LiveMap
              lat={location.latitude}
              lng={location.longitude}
              accuracy={location.accuracy}
              label={location.label}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink/50">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> Updated {timeAgo(location.lastUpdatedAt)}
                {location.accuracy ? ` · ±${Math.round(location.accuracy)} m` : ""}
              </span>
              <span>Expires {formatDate(location.expiresAt, true)}</span>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-forest/20 bg-canvas/60 px-4 py-8 text-center">
            <MapPin className="mx-auto h-6 w-6 text-leaf/60" />
            <p className="mt-2 text-sm font-medium text-forest">The farmer has not shared a live location.</p>
            <p className="mt-1 text-xs text-ink/50">
              Location sharing is optional and requires the farmer&apos;s explicit consent on this order.
            </p>
          </div>
        )}

        <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
          <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-leaf" />
          Only you and the farmer can see this location. It stops automatically when it expires or the farmer ends sharing.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-forest">Share live location</h2>
          <p className="mt-0.5 text-xs text-ink/50">
            Optional. Helps the buyer or transporter find your farm gate.
          </p>
        </div>
        <Badge tone={active ? "leaf" : "gray"}>{active ? "Sharing" : "Off"}</Badge>
      </div>

      {active && location ? (
        <div className="mt-4 space-y-3">
          <LiveMap
            lat={location.latitude}
            lng={location.longitude}
            accuracy={location.accuracy}
            label={location.label}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink/50">
            <span className="inline-flex items-center gap-1">
              <LocateFixed className="h-3 w-3" /> Updated {timeAgo(location.lastUpdatedAt)}
            </span>
            <span>Auto-stops {formatDate(location.expiresAt, true)}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={stopSharing} loading={busy} className="w-full">
            <Square className="h-3.5 w-3.5" /> Stop sharing location
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-dashed border-forest/20 bg-canvas/60 px-4 py-6 text-center">
            <MapPin className="mx-auto h-6 w-6 text-leaf/60" />
            <p className="mt-2 text-sm font-medium text-forest">
              {completed ? "This order is complete." : "Location is not being shared."}
            </p>
            <p className="mt-1 text-xs text-ink/50">
              {completed
                ? "Live location can no longer be started for a completed order."
                : "Turn it on only when you are ready for the buyer to see your current position."}
            </p>
          </div>

          {!completed && (
            <>
              <Checkbox
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                label={
                  <span className="text-xs">
                    I consent to sharing my device&apos;s current location with the buyer on this order. I can stop
                    sharing at any time.
                  </span>
                }
              />
              <Button onClick={startSharing} loading={busy} disabled={!consent} className="w-full">
                <LocateFixed className="h-4 w-4" /> Start sharing location
              </Button>
            </>
          )}
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-leaf" />
        Your exact GPS position is never shown on your public listing. It is visible only inside this accepted order and
        expires automatically after the configured window.
      </p>
    </div>
  );
}
