import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Database,
  HandCoins,
  Leaf,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sprout,
  Truck,
  Warehouse
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button, Badge, SectionHeading } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";

export const metadata: Metadata = {
  title: "About & data policy",
  description:
    "How CropConnect connects Indian farmers and buyers directly, how offers and contact sharing work, and exactly how market price data is sourced and labelled."
};

const ROLES = [
  {
    icon: Sprout,
    title: "Farmers",
    body: "List the harvest with quantity, grade and pickup village. Accept, decline or counter every offer. Contact details stay private until a deal is agreed."
  },
  {
    icon: HandCoins,
    title: "Buyers",
    body: "Source directly from the farm. Propose price and quantity, negotiate transparently, then chat or call once the farmer accepts."
  },
  {
    icon: Truck,
    title: "Transport providers",
    body: "List vehicles and service areas. Receive pickup requests from farmers and update the booking as the load moves."
  },
  {
    icon: Warehouse,
    title: "Storage providers",
    body: "Publish cold rooms, grain vaults and available capacity. Accept requests so farmers can hold produce instead of distress selling."
  }
];

const FAQS = [
  {
    q: "Does CropConnect charge a commission?",
    a: "The demonstration build charges no platform commission. Real deployment would publish any fees before a trade, and the offer screen would show them explicitly."
  },
  {
    q: "Are the mandi prices live?",
    a: "Only when a data.gov.in / AGMARKNET API key is configured on the server. Otherwise every price row and chart is bundled sample data, labelled SAMPLE DATA. The selling planner is a simplified estimate, not a price guarantee."
  },
  {
    q: "When is my phone number shared?",
    a: "Never on a public listing. A phone number becomes visible to the other party only after an offer is accepted and an order exists. The API checks that the requester is the farmer or buyer on that specific order."
  },
  {
    q: "Who can see my live location?",
    a: "Only the buyer on a specific accepted order, and only after the farmer ticks a consent box and starts sharing. Sharing is time-limited, can be stopped immediately, and is never shown on the public listing."
  },
  {
    q: "Can another buyer see my offers?",
    a: "No. Offer endpoints are scoped by role: a buyer only receives offers where they are the buyer, a farmer only offers on their own listings, and unrelated users get a 403."
  }
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About CropConnect"
        title="A straighter line from the farm to the buyer"
        description="CropConnect removes the information gap between farmers and buyers. Transparent offers, consent-based contact sharing, and logistics tools — built for Indian agriculture."
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/about", label: "About" }
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="harvest" className="bg-white/95">Demo build</Badge>
          <Badge tone="leaf" className="bg-white/95">Privacy by design</Badge>
        </div>
      </PageHero>

      <section className="section">
        <div className="container-page grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="eyebrow mb-2">Why we built this</p>
            <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
              Farmers should not have to guess what their crop is worth.
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink/65">
              <p>
                In a traditional mandi chain, the farmer often learns the price after the produce is weighed, and the
                buyer&apos;s identity and margins are opaque. CropConnect flips that: the asking price, quantity and
                grade are visible up front, and every counter-offer is recorded.
              </p>
              <p>
                The platform is deliberately narrow. It handles discovery, negotiation, contact consent, order status,
                chat, transport and storage. It does not process payments or pretend to guarantee a profit.
              </p>
              <p>
                This is a working demonstration project with seeded farmer, buyer, transport and storage profiles.
                Names, quotes and prices are illustrative unless clearly labelled live.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { value: "0%", label: "Demo commission" },
                { value: "4", label: "Account roles" },
                { value: "1:1", label: "Price negotiation" },
                { value: "100%", label: "Labelled data" }
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-forest/10 bg-white px-3 py-2.5 text-center shadow-sm">
                  <p className="font-display text-xl font-semibold text-forest">{item.value}</p>
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 overflow-hidden rounded-2xl bg-mist shadow-card">
              <div className="relative aspect-[16/9]">
                <SmartImage src="/assets/hero/hero-farmer.jpg" alt="Farmer standing in a green field in India" />
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl bg-mist shadow-card">
              <div className="relative aspect-square">
                <SmartImage src="/assets/people/story-1.jpg" alt="Indian farmer holding freshly harvested produce" />
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl bg-mist shadow-card">
              <div className="relative aspect-square">
                <SmartImage src="/assets/people/story-3.jpg" alt="Farmer tending crops in the field" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="One platform, four roles"
            title="Built for everyone in the chain"
            description="Each role gets a dashboard scoped to its own data. A transport provider cannot read buyer offers; a buyer cannot see another buyer's negotiation."
            align="center"
          />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role) => (
              <div key={role.title} className="rounded-2xl border border-forest/10 bg-canvas/70 p-5 transition hover:-translate-y-0.5 hover:shadow-card">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest text-harvest">
                  <role.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-forest">{role.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/60">{role.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading
            eyebrow="The workflow"
            title="How a deal actually happens"
            description="There is no hidden handshake. Every step is visible to both parties and gated by the previous one."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", title: "List", body: "A farmer publishes crop, quantity, grade, harvest date and pickup village. Photos are uploaded and validated." },
              { step: "02", title: "Offer", body: "A buyer proposes a price and quantity. The farmer can accept, decline or counter. History is preserved." },
              { step: "03", title: "Accept", body: "Acceptance creates an order, reveals phone numbers to the two parties, and opens order chat." },
              { step: "04", title: "Fulfil", body: "Advance through transport, dispatch, delivery and completion. Live location is optional and consented." }
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
                <p className="font-display text-2xl font-bold text-harvest">{item.step}</p>
                <h3 className="mt-2 font-display text-base font-semibold text-forest">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/60">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="data" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow mb-2">Data &amp; transparency</p>
            <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
              What is real, what is sample, and what stays private.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/60">
              Trust in an agricultural marketplace depends on being honest about data. These are the exact rules the
              build follows.
            </p>
            <div className="mt-5 space-y-3">
              <DataRow icon={Database} title="Mandi prices">
                Fetched from the official data.gov.in AGMARKNET resource when <code className="rounded bg-forest/5 px-1 text-[11px]">DATA_GOV_IN_API_KEY</code> is
                configured. Without it, rows are bundled illustrative data and every screen carries a SAMPLE DATA badge.
              </DataRow>
              <DataRow icon={Banknote} title="Selling planner">
                Uses sample prices plus explicit assumptions for transport, mandi commission and hamali. It ranks
                estimated net realisation. It is not a forecast or a profit guarantee.
              </DataRow>
              <DataRow icon={ShieldCheck} title="Phone numbers">
                Stored server-side, never returned on public crop endpoints. The order detail endpoint checks that the
                requester is the farmer or buyer on that order before returning a phone number.
              </DataRow>
              <DataRow icon={MapPin} title="GPS &amp; live location">
                Farm coordinates are optional and used for distance estimates. Live GPS requires explicit consent,
                is visible only to the buyer on that order, and expires automatically.
              </DataRow>
              <DataRow icon={BadgeCheck} title="Seed &amp; demo data">
                Profiles, quotes and completed statistics are seeded demonstration records. They are not claims about
                real farms, real buyers or real trades.
              </DataRow>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-harvest/50 bg-harvest/10 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-[#6b5000]">
                <Database className="h-4 w-4" /> Switching on live prices
              </p>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink/65">
                <li>1. Create a free account at data.gov.in.</li>
                <li>2. Subscribe to the AGMARKNET daily market price resource.</li>
                <li>3. Put the key in the server <code className="rounded bg-white/70 px-1">.env</code> as <code className="rounded bg-white/70 px-1">DATA_GOV_IN_API_KEY</code>.</li>
                <li>4. Restart the server. Price screens switch to a LIVE badge and cite the source.</li>
              </ol>
              <p className="mt-2 text-[10px] text-ink/45">
                Source availability and delay depend on the government portal. The app falls back to labelled sample rows if the feed fails.
              </p>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-canvas p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-forest">
                <ShieldCheck className="h-4 w-4 text-leaf" /> Privacy summary
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink/65">
                <li>• Passwords are hashed with bcrypt; sessions use signed httpOnly cookies.</li>
                <li>• Server-side route guards block cross-role dashboard access.</li>
                <li>• Offers, orders, messages and bookings are filtered by participant ID on the server.</li>
                <li>• Uploads are magic-byte checked and limited to JPEG, PNG or WebP under 5 MB.</li>
                <li>• Environment secrets never reach the browser bundle.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow="Common questions" title="Things buyers and farmers ask" align="center" />
          <div className="mx-auto mt-8 max-w-3xl space-y-3">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group rounded-2xl border border-forest/10 bg-white px-4 py-3 shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-forest">
                  {faq.q}
                  <span className="text-leaf transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink/60">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="overflow-hidden rounded-3xl bg-forest p-6 text-white sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">Get started</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
                List a harvest or source direct from the farm.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-white/65">
                Registration takes a minute. Demo logins are available on the sign-in page if you want to explore the
                dashboards first.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button href="/register?role=farmer" variant="harvest">
                  Create a farmer account <ArrowRight className="h-4 w-4" />
                </Button>
                <Button href="/register?role=buyer" variant="ghost" className="text-white hover:bg-white/10">
                  Create a buyer account
                </Button>
                <Button href="/login" variant="ghost" className="text-white hover:bg-white/10">
                  Use a demo login
                </Button>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-4">
                <MessageSquare className="mx-auto h-5 w-5 text-harvest" />
                <p className="mt-2 text-xs font-semibold">Order chat</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-4">
                <Leaf className="mx-auto h-5 w-5 text-harvest" />
                <p className="mt-2 text-xs font-semibold">No middlemen</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-forest/10 bg-white py-8">
        <div className="container-page flex flex-col gap-3 text-xs text-ink/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Photo credits and licences are documented in{" "}
            <Link href="/assets/ATTRIBUTION.md" className="font-semibold text-leaf hover:underline">
              ATTRIBUTION.md
            </Link>
            .
          </p>
          <p>Questions? Write to hello@cropconnect.example (demo address).</p>
        </div>
      </section>
    </>
  );
}

function DataRow({
  icon: Icon,
  title,
  children
}: {
  icon: typeof Database;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-forest/10 bg-canvas/60 p-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-mist text-forest">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xs font-semibold text-forest">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-ink/55">{children}</p>
      </div>
    </div>
  );
}
