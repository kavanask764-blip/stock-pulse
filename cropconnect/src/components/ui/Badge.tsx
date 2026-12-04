import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "leaf" | "harvest" | "mist" | "gray" | "red" | "blue" | "ink" | "outline";

const TONES: Record<Tone, string> = {
  leaf: "border-leaf/20 bg-leaf/10 text-leaf",
  harvest: "border-harvest/60 bg-harvest/20 text-[#6b5000]",
  mist: "border-forest/10 bg-mist text-forest",
  gray: "border-ink/10 bg-ink/5 text-ink/70",
  red: "border-red-200 bg-red-50 text-red-700",
  blue: "border-sky-200 bg-sky-50 text-sky-700",
  ink: "border-forest bg-forest text-white",
  outline: "border-forest/20 bg-white text-forest"
};

export function Badge({
  children,
  tone = "mist",
  className
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const label = status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase());

  const tone: Tone =
    status === "COMPLETED" || status === "ACCEPTED" || status === "ACTIVE"
      ? "leaf"
      : status === "REJECTED" || status === "CANCELLED" || status === "SOLD"
        ? "red"
        : status === "PENDING"
          ? "harvest"
          : status === "COUNTERED" || status === "DISPATCHED" || status === "IN_TRANSIT"
            ? "blue"
            : "mist";

  return <Badge tone={tone}>{label}</Badge>;
}
