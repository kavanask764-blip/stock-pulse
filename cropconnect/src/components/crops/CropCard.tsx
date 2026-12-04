import Link from "next/link";
import { MapPin, Sprout, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { Avatar } from "@/components/ui/Avatar";
import { formatINR, formatNumber, timeAgo, cn } from "@/lib/utils";
import type { CropListing } from "@/types";

export function CropCard({ listing, className }: { listing: CropListing; className?: string }) {
  const farmerName = listing.farmer?.name ?? "CropConnect farmer";
  const unitLabel = listing.unit === "kg" ? "kg" : listing.unit;
  const lotValue = listing.expectedPrice * (listing.unit === "quintal" ? 100 : listing.unit === "tonne" ? 1000 : 1) * listing.quantity;

  return (
    <Link
      href={`/marketplace/${listing.id}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-leaf/30 hover:shadow-lift",
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        <SmartImage
          src={listing.imageUrl}
          alt={listing.cropName}
          className="transition duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge tone="leaf" className="bg-white/95 backdrop-blur">
            <Sprout className="h-3 w-3" /> {listing.category?.name ?? "Produce"}
          </Badge>
          <Badge tone="harvest" className="bg-white/95 backdrop-blur">
            Grade {listing.quality}
          </Badge>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f2417]/75 to-transparent p-3 pt-10">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="font-display text-lg font-semibold leading-tight text-white">{listing.cropName}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/75">
                <MapPin className="h-3 w-3" /> {listing.village}, {listing.district}
              </p>
            </div>
            <p className="shrink-0 rounded-lg bg-white/95 px-2 py-1 text-right">
              <span className="block font-display text-sm font-bold leading-none text-forest">
                {formatINR(listing.expectedPrice)}
              </span>
              <span className="text-[9px] font-medium uppercase tracking-wide text-ink/50">per kg</span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="mist">{formatNumber(listing.quantity)} {unitLabel}</Badge>
          {typeof listing.distanceKm === "number" && (
            <Badge tone="gray">{listing.distanceKm} km away</Badge>
          )}
          {listing._count?.offers ? (
            <Badge tone="blue">
              <TrendingUp className="h-3 w-3" /> {listing._count.offers} offer{listing._count.offers === 1 ? "" : "s"}
            </Badge>
          ) : null}
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink/55">
          {listing.description || `Fresh ${listing.cropName.toLowerCase()} directly from the farm.`}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={farmerName} src={listing.farmer?.avatarUrl} size="xs" />
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-semibold text-forest">{farmerName}</span>
              <span className="block text-[10px] text-ink/40">Listed {timeAgo(listing.createdAt)}</span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-forest/60">
            <Star className="h-3 w-3 fill-harvest text-harvest" />
            {listing.farmer?.avgRating ? listing.farmer.avgRating.toFixed(1) : "New"}
          </span>
        </div>

        <div className="mt-3 border-t border-dashed border-forest/10 pt-2.5 text-[10px] text-ink/40">
          Approx. lot value{" "}
          <span className="font-semibold text-forest/70">{formatINR(lotValue)}</span>
        </div>
      </div>
    </Link>
  );
}
