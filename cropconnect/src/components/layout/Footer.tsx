import Link from "next/link";
import { Leaf, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";

const LINKS = {
  marketplace: [
    { href: "/marketplace", label: "Browse crops" },
    { href: "/market-prices", label: "Mandi prices" },
    { href: "/market-prices#advisor", label: "Where to sell" },
    { href: "/register?role=farmer", label: "Sell your harvest" }
  ],
  services: [
    { href: "/transport", label: "Find transport" },
    { href: "/storage", label: "Cold storage" },
    { href: "/about", label: "How CropConnect works" },
    { href: "/about#data", label: "Data & transparency" }
  ],
  account: [
    { href: "/login", label: "Sign in" },
    { href: "/register", label: "Create an account" },
    { href: "/dashboard/farmer", label: "Farmer dashboard" },
    { href: "/dashboard/buyer", label: "Buyer dashboard" }
  ]
};

export function Footer() {
  return (
    <footer className="mt-16 bg-forest text-white">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              A direct agricultural marketplace for India — transparent offers, verified profiles, and
              logistics support so farmers keep more of every rupee.
            </p>
            <div className="mt-5 space-y-2 text-xs text-white/55">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-harvest" /> Bengaluru, Karnataka · serving farmers across India
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-harvest" /> hello@cropconnect.example
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-harvest" /> Support line available after sign-in
              </p>
            </div>
          </div>

          <FooterColumn title="Marketplace" links={LINKS.marketplace} />
          <FooterColumn title="Services" links={LINKS.services} />
          <FooterColumn title="Account" links={LINKS.account} />
        </div>

        <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <ShieldCheck className="h-5 w-5 shrink-0 text-harvest" />
            <p className="text-xs leading-relaxed text-white/55">
              <span className="font-semibold text-white/80">Data transparency:</span> mandi prices on this
              site are bundled sample data unless a data.gov.in / AGMARKNET API key is configured. Every price
              screen is labelled accordingly, and the selling planner uses simplified cost assumptions. Phone
              numbers and live locations are only shared inside an accepted order, with explicit consent.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CropConnect. A demonstration project. Not a live trading platform.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/about#data" className="transition hover:text-white/70">
              Data policy
            </Link>
            <Link href="/assets/ATTRIBUTION.md" className="transition hover:text-white/70">
              Photo credits
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="h-3 w-3 text-harvest" /> Built for Indian agriculture
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: Array<{ href: string; label: string }> }) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.href}-${link.label}`}>
            <Link href={link.href} className="text-sm text-white/70 transition hover:text-harvest">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
