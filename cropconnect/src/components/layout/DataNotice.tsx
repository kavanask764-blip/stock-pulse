import { AlertTriangle, BadgeCheck, CalendarDays, Database } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function DataNotice({
  mode,
  source,
  notice,
  latestDate,
  className
}: {
  mode: "LIVE" | "SAMPLE";
  source?: string;
  notice?: string;
  latestDate?: string | null;
  className?: string;
}) {
  const live = mode === "LIVE";
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-start",
        live ? "border-leaf/25 bg-leaf/5" : "border-harvest/50 bg-harvest/10",
        className
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          live ? "bg-leaf text-white" : "bg-harvest text-[#3a2b00]"
        )}
      >
        {live ? <BadgeCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("text-sm font-bold", live ? "text-forest" : "text-[#6b5000]")}>
            {live ? "LIVE DATA · AGMARKNET" : "SAMPLE DATA · NOT LIVE"}
          </p>
          {latestDate && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/45">
              <CalendarDays className="h-3 w-3" /> {formatDate(latestDate)}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink/65">
          {notice ??
            (live
              ? "Prices are fetched from the official data.gov.in AGMARKNET resource. Availability and delay depend on the source portal."
              : "These rows are bundled illustrative data for the interface. They are not current mandi prices and must not be used for real trading decisions.")}
        </p>
        {source && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-ink/40">
            <Database className="h-3 w-3" /> Source: {source}
          </p>
        )}
      </div>
    </div>
  );
}
