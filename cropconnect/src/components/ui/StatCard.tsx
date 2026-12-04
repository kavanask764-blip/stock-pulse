import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "mist",
  className
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "mist" | "harvest" | "white" | "forest";
  className?: string;
}) {
  const tones = {
    mist: "bg-mist/70 border-forest/10 text-forest",
    harvest: "bg-harvest/15 border-harvest/40 text-[#6b5000]",
    white: "bg-white border-forest/10 text-forest",
    forest: "bg-forest border-forest text-white"
  };

  return (
    <div className={cn("rounded-2xl border p-4 sm:p-5", tones[tone], className)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-xs font-semibold uppercase tracking-wide", tone === "forest" ? "text-white/70" : "text-ink/55")}>
          {label}
        </p>
        {icon && (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", tone === "forest" ? "bg-white/10" : "bg-white/70")}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-2xl font-semibold leading-tight sm:text-3xl">{value}</p>
      {hint && (
        <p className={cn("mt-1 text-xs", tone === "forest" ? "text-white/60" : "text-ink/50")}>{hint}</p>
      )}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
  className
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="font-display text-2xl font-semibold leading-tight text-forest sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-ink/60 sm:text-[15px]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
