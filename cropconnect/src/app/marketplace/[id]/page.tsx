"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Share2,
  ShieldCheck,
  Sprout,
  Star,
  Tractor,
  UserRound
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { OfferForm } from "@/components/crops/OfferForm";
import { CropCard } from "@/components/crops/CropCard";
import { Avatar, Badge, Button, EmptyState, PageLoader } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatDate, formatINR, formatNumber, timeAgo } from "@/lib/utils";
import type { CropListing } from "@/types";

type CropDetail = CropListing & {
  canEdit?: boolean;
  farmer: NonNullable<CropListing["farmer"]> & { avgRating?: number | null; reviewCount?: number };
};

export default function CropDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { success } = useToast();
  const [listing, setListing] = useState<CropDetail | null>(null);
  const [related, setRelated] = useState<CropListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<CropDetail>(`/api/crops/${params.id}`)
      .then((data) => {
        if (cancelled) return;
        setListing(data);
        const categoryKey = data.category?.slug ?? data.categoryId;
        return apiFetch<{ items: CropListing[] }>(`/api/crops?category=${categoryKey}&pageSize=5`)
          .then((result) => {
            if (!cancelled) setRelated(result.items.filter((item) => item.id !== data.id).slice(0, 4));
          })
          .catch(() => undefined);
      })
      .catch((err) => {
        if (!cancelled) setError(formatApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (loading) return <PageLoader label="Loading crop details…" />;

  if (error || !listing) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Crop listing not found"
          description={error ?? "This listing may have been sold or removed. Browse other fresh harvests instead."}
          action={<Button href="/marketplace">Back to marketplace</Button>}
        />
      </div>
    );
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      success("Listing link copied.");
    } catch {
      success("Copy the URL from your browser address bar.");
    }
  };

  const farmer = listing.farmer;
  const isOwner = Boolean(listing.canEdit);
  const isBuyer = user?.role === "BUYER";

  return (
    <>
      <PageHero
        eyebrow={listing.category?.name ?? "Crop listing"}
        title={listing.cropName}
        description={`${listing.village}, ${listing.district}, ${listing.state} · listed ${timeAgo(listing.createdAt)}`}
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/marketplace", label: "Marketplace" },
          { href: `/marketplace/${listing.id}`, label: listing.cropName }
        ]}
      >
        <Button href="/marketplace" variant="ghost" size="sm" className="text-white hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" /> Back to listings
        </Button>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-3xl border border-forest/10 bg-mist shadow-card">
              <div className="relative aspect-[4/3]">
                <SmartImage src={listing.imageUrl} alt={listing.cropName} eager />
              </div>
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone="leaf" className="bg-white/95 text-forest">
                  <Sprout className="h-3 w-3" /> {listing.category?.name ?? "Produce"}
                </Badge>
                <Badge tone="harvest" className="bg-white/95">Grade {listing.quality}</Badge>
                {listing.status !== "ACTIVE" && <Badge tone="red" className="bg-white/95">{listing.status}</Badge>}
              </div>
              <button
                type="button"
                onClick={share}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-forest shadow transition hover:bg-white"
                aria-label="Copy listing link"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
              <h2 className="font-display text-lg font-semibold text-forest">About this harvest</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/65">
                {listing.description ||
                  `Fresh ${listing.cropName.toLowerCase()} available directly from the farm. Contact is enabled after an offer is accepted.`}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Fact icon={<Sprout className="h-4 w-4" />} label="Crop" value={listing.cropName} />
                <Fact icon={<CheckCircle2 className="h-4 w-4" />} label="Grade" value={`Grade ${listing.quality}`} />
                <Fact
                  icon={<CalendarDays className="h-4 w-4" />}
                  label="Harvested"
                  value={formatDate(listing.harvestDate)}
                />
                <Fact icon={<MapPin className="h-4 w-4" />} label="District" value={listing.district} />
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <Avatar name={farmer.name} src={farmer.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-semibold text-forest">{farmer.name}</h2>
                    <Badge tone="mist">
                      <ShieldCheck className="h-3 w-3" /> Farmer profile
                    </Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-ink/50">
                    <MapPin className="h-3 w-3" />
                    {farmer.farmerProfile?.village ?? listing.village}, {farmer.farmerProfile?.district ?? listing.district}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] text-ink/45">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 fill-harvest text-harvest" />
                      {farmer.avgRating ? `${farmer.avgRating.toFixed(1)} (${farmer.reviewCount ?? 0})` : "New profile"}
                    </span>
                    <span>· Joined {formatDate(farmer.createdAt)}</span>
                  </p>
                </div>
              </div>
              {farmer.farmerProfile?.bio && (
                <p className="mt-3 rounded-xl bg-canvas px-3 py-2.5 text-xs leading-relaxed text-ink/60">
                  {farmer.farmerProfile.bio}
                </p>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-mist/60 px-2 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Pickup</p>
                  <p className="truncate text-[11px] font-semibold text-forest">{listing.village}</p>
                </div>
                <div className="rounded-xl bg-mist/60 px-2 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Listings</p>
                  <p className="text-[11px] font-semibold text-forest">Active</p>
                </div>
                <div className="rounded-xl bg-mist/60 px-2 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Contact</p>
                  <p className="text-[11px] font-semibold text-forest">After acceptance</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-forest">
                <ShieldCheck className="h-4 w-4 text-leaf" /> How your details stay private
              </h2>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink/60">
                <li className="flex gap-2"><span className="text-leaf">•</span> The farmer sees your offer, quantity and delivery city, not your phone number.</li>
                <li className="flex gap-2"><span className="text-leaf">•</span> Phone numbers unlock only when an offer is accepted, and only for the two parties.</li>
                <li className="flex gap-2"><span className="text-leaf">•</span> GPS location is never shown on a public listing.</li>
                <li className="flex gap-2"><span className="text-leaf">•</span> Other buyers cannot see your offers or negotiation history.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-leaf">
                    {listing.category?.name ?? "Fresh produce"}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-semibold text-forest">{listing.cropName}</h1>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink/50">
                    <MapPin className="h-3.5 w-3.5" /> {listing.pickupLocation}
                  </p>
                </div>
                <Badge tone="harvest">Grade {listing.quality}</Badge>
              </div>

              <div className="mt-4 flex items-end gap-2 rounded-2xl bg-mist/60 px-4 py-3">
                <p className="font-display text-3xl font-bold text-forest">{formatINR(listing.expectedPrice)}</p>
                <p className="mb-1 text-xs text-ink/50">per kg · asking price</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-forest/10 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Available</p>
                  <p className="text-sm font-semibold text-forest">{formatNumber(listing.quantity)} {listing.unit}</p>
                </div>
                <div className="rounded-xl border border-forest/10 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Approx. lot value</p>
                  <p className="text-sm font-semibold text-forest">
                    {formatINR(listing.expectedPrice * (listing.unit === "quintal" ? 100 : listing.unit === "tonne" ? 1000 : 1) * listing.quantity)}
                  </p>
                </div>
                <div className="rounded-xl border border-forest/10 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Harvest date</p>
                  <p className="text-sm font-semibold text-forest">{formatDate(listing.harvestDate)}</p>
                </div>
                <div className="rounded-xl border border-forest/10 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Offers received</p>
                  <p className="text-sm font-semibold text-forest">{listing._count?.offers ?? 0}</p>
                </div>
              </div>

              {isOwner ? (
                <div className="mt-4 space-y-2">
                  <Button href="/dashboard/farmer?tab=listings" full variant="secondary">
                    Manage this listing <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button href="/dashboard/farmer?tab=offers" full variant="ghost">
                    Review offers
                  </Button>
                </div>
              ) : authLoading ? (
                <div className="mt-4 skeleton h-11 w-full" />
              ) : !user ? (
                <div className="mt-4 space-y-2">
                  <Button href={`/login?next=/marketplace/${listing.id}`} full>
                    Sign in to make an offer <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button href={`/register?role=buyer&next=/marketplace/${listing.id}`} full variant="secondary">
                    Create a buyer account
                  </Button>
                </div>
              ) : isBuyer ? (
                <p className="mt-4 rounded-xl bg-leaf/5 px-3 py-2.5 text-center text-[11px] font-medium text-leaf">
                  You are signed in as a buyer. Use the offer form below.
                </p>
              ) : (
                <p className="mt-4 rounded-xl bg-mist px-3 py-2.5 text-center text-[11px] text-forest/70">
                  This account type cannot make purchase offers. Farmers manage listings; buyers negotiate.
                </p>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3 text-[10px] text-ink/45">
                <span className="flex items-center gap-1"><Tractor className="h-3.5 w-3.5" /> Farm-gate pickup</span>
                <span className="flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> Direct to farmer</span>
              </div>
            </div>

            {user && isBuyer && <OfferForm listing={listing} user={user} />}

            {!user && (
              <div className="rounded-2xl border border-dashed border-forest/20 bg-white/60 p-4 text-center">
                <p className="text-xs font-semibold text-forest">Why sign in?</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
                  Offers, negotiation history, order chat and contact reveal all live in a verified account. It takes
                  under a minute to register.
                </p>
              </div>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1">More from this category</p>
                <h2 className="font-display text-xl font-semibold text-forest sm:text-2xl">Similar fresh listings</h2>
              </div>
              <Link href={`/marketplace?category=${listing.category?.slug ?? ""}`} className="text-xs font-semibold text-leaf hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <CropCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-forest/10 bg-canvas/60 px-2.5 py-2 text-center">
      <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-mist text-leaf">{icon}</span>
      <p className="mt-1 text-[9px] uppercase tracking-wide text-ink/40">{label}</p>
      <p className="truncate text-[11px] font-semibold text-forest">{value}</p>
    </div>
  );
}
