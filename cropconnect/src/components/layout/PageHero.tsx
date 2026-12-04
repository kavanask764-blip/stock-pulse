import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumb,
  children,
  className
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumb?: Array<{ href: string; label: string }>;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden bg-forest text-white", className)}>
      <div className="absolute inset-0 opacity-[0.13] surface-grid" aria-hidden />
      <div
        className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-leaf/30 blur-3xl"
        aria-hidden
      />
      <div
        className="absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-harvest/15 blur-3xl"
        aria-hidden
      />
      <div className="container-page relative py-12 sm:py-16">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav className="mb-4 flex flex-wrap items-center gap-1 text-[11px] text-white/55" aria-label="Breadcrumb">
            {breadcrumb.map((item, index) => (
              <span key={item.href} className="inline-flex items-center gap-1">
                {index > 0 && <ChevronRight className="h-3 w-3 text-white/30" />}
                <Link href={item.href} className="transition hover:text-white">
                  {item.label}
                </Link>
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">{eyebrow}</p>}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">{title}</h1>
            {description && <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-[15px]">{description}</p>}
          </div>
          {children && <div className="shrink-0">{children}</div>}
        </div>
      </div>
    </section>
  );
}
