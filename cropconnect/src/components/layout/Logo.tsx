import Link from "next/link";
import { Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  light = false,
  compact = false,
  className
}: {
  light?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="CropConnect home">
      <span
        className={cn(
          "grid h-10 w-10 place-items-center rounded-2xl shadow-sm transition group-hover:scale-105",
          light ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-forest text-mist"
        )}
      >
        <Sprout className="h-5 w-5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className={cn("font-display text-[21px] font-bold tracking-tight", light ? "text-white" : "text-forest")}>
            Crop<span className={light ? "text-harvest" : "text-leaf"}>Connect</span>
          </span>
          <span
            className={cn(
              "mt-1 block text-[8.5px] font-semibold uppercase tracking-[0.28em]",
              light ? "text-white/55" : "text-forest/45"
            )}
          >
            Farm to buyer
          </span>
        </span>
      )}
    </Link>
  );
}
