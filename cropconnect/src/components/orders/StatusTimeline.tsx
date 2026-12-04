import { Check } from "lucide-react";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusTimeline({ status }: { status: string }) {
  const current = Math.max(0, ORDER_STATUSES.indexOf(status as OrderStatus));

  return (
    <div>
      <div className="hidden items-start justify-between gap-1 sm:flex">
        {ORDER_STATUSES.map((step, index) => {
          const done = index <= current;
          return (
            <div key={step} className="relative flex flex-1 flex-col items-center text-center">
              {index > 0 && (
                <span
                  className={cn(
                    "absolute right-1/2 top-4 h-0.5 w-full",
                    index <= current ? "bg-leaf" : "bg-forest/10"
                  )}
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  "relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 text-[11px] font-bold",
                  done
                    ? "border-leaf bg-leaf text-white"
                    : "border-forest/15 bg-white text-ink/35"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span className={cn("mt-2 px-1 text-[10px] font-semibold leading-tight", done ? "text-forest" : "text-ink/35")}>
                {ORDER_STATUS_LABELS[step]}
              </span>
            </div>
          );
        })}
      </div>

      <ol className="space-y-2 sm:hidden">
        {ORDER_STATUSES.map((step, index) => {
          const done = index <= current;
          return (
            <li key={step} className="flex items-center gap-2.5">
              <span
                className={cn(
                  "grid h-6 w-6 place-items-center rounded-full border text-[10px] font-bold",
                  done ? "border-leaf bg-leaf text-white" : "border-forest/15 bg-white text-ink/35"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className={cn("text-xs font-medium", done ? "text-forest" : "text-ink/35")}>
                {ORDER_STATUS_LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
