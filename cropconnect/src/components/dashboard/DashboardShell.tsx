"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Tabs, type TabItem } from "@/components/ui";
import { cn } from "@/lib/utils";

export function DashboardShell({
  eyebrow,
  title,
  description,
  tabs,
  tab,
  onTab,
  actions,
  children,
  className
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  tabs?: TabItem[];
  tab?: string;
  onTab?: (value: string) => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("pb-8", className)}>
      <section className="relative overflow-hidden bg-forest text-white">
        <div className="absolute inset-0 opacity-[0.12] surface-grid" aria-hidden />
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-leaf/30 blur-3xl" aria-hidden />
        <div className="container-page relative py-9 sm:py-11">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              {eyebrow && (
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-harvest">{eyebrow}</p>
              )}
              <h1 className="font-display text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
              {description && <p className="mt-1.5 max-w-2xl text-sm text-white/65">{description}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {actions ?? (
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Browse marketplace <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page">
        {tabs && tab && onTab && (
          <div className="-mt-5 sm:-mt-6">
            <Tabs tabs={tabs} value={tab} onChange={onTab} className="shadow-card" />
          </div>
        )}
        <div className={cn(tabs ? "mt-6" : "mt-8")}>{children}</div>
      </div>
    </div>
  );
}
