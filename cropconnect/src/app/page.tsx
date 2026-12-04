import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  HandCoins,
  Leaf,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
  Warehouse
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CATEGORY_INFO } from "@/lib/crop-catalog";
import { DISTRICTS, MARKET_SOURCE_SAMPLE } from "@/lib/indian-markets";
import { CropCard } from "@/components/crops/CropCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { Badge, Button } from "@/components/ui";
import { SectionHeading } from "@/components/ui/StatCard";
import { formatINR, formatNumber } from "@/lib/utils";
import type { CropListing } from "@/types";

export const dynamic = "force-dynamic";

const SNAPSHOT_CROPS = ["Tomato", "Onion", "Ragi", "Mango"];

export default async function HomePage() {
  const latestPrice = await prisma.marketPrice.findFirst({
    where: { isSample: true },
    orderBy: { date: "desc" },
    select: { date: true }
  });

  const [listings, categories, farmerCount, activeListings, districtRows, snapshotRows] = await Promise.all([
    prisma.cropListing.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        farmer: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            createdAt: true,
            farmerProfile: { select: { village: true, district: true, state: true, bio: true } }
          }
        },
        _count: { select: { offers: true } }
      }
    }),
    prisma.cropCategory.findMany({
      include: { _count: { select: { listings: true } } }
    }),
    prisma.user.count({ where: { role: "FARMER" } }),
    prisma.cropListing.count({ where: { status: "ACTIVE" } }),
    prisma.cropListing.groupBy({ by: ["district"], _count: { _all: true } }),
    latestPrice
      ? prisma.marketPrice.groupBy({
          by: ["cropName", "category"],
          where: { isSample: true, date: latestPrice.date, cropName: { in: SNAPSHOT_CROPS } },
          _avg: { modalPrice: true, minPrice: true, maxPrice: true },
          _count: { _all: true }
        })
      : Promise.resolve([])
  ]);

  const serialised: CropListing[] = listings.map((listing) => ({
    ...listing,
    createdAt: listing.createdAt.toISOString(),
    harvestDate: listing.harvestDate.toISOString(),
    farmer: listing.farmer
      ? {
          ...listing.farmer,
          createdAt: listing.farmer.createdAt.toISOString(),
          reviewCount: 0
        }
      : undefined
  }));

  const categoryCounts = new Map(categories.map((category) => [category.slug, category._count.listings]));
  const snapshot = [...snapshotRows]
    .map((row) => ({
      cropName: row.cropName,
      category: row.category,
      modalPrice: Math.round(row._avg.modalPrice ?? 0),
      minPrice: Math.round(row._avg.minPrice ?? 0),
      maxPrice: Math.round(row._avg.maxPrice ?? 0),
      markets: row._count._all
    }))
    .sort((a, b) => SNAPSHOT_CROPS.indexOf(a.cropName) - SNAPSHOT_CROPS.indexOf(b.cropName));

  return (
    <>
      {/* HERO */}
      <section className="relative isolate min-h-[640px] overflow-hidden bg-forest text-white">
        <SmartImage
          src="/assets/hero/hero-farmer.jpg"
          alt="Farmer working in a green paddy field in India"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          eager
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0c2416]/95 via-[#0c2416]/80 to-[#0c2416]/30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0c2416]/70 via-transparent to-transparent" />
        <div className="absolute inset-0 -z-10 opacity-20 surface-grid" />

        <div className="container-page relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.75fr] lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
              <Leaf className="h-3.5 w-3.5 text-harvest" /> India&apos;s direct farm marketplace
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-[3.6rem]">
              From the farm.
              <span className="block text-harvest">Directly to your business.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              Buy and sell fresh produce without middlemen. Farmers list the harvest, buyers make transparent
              offers, and both sides agree on a price before contact details are shared.
            </p>

            <form
              action="/marketplace"
              method="get"
              className="mt-7 rounded-2xl border border-white/15 bg-white/95 p-2 shadow-lift backdrop-blur sm:flex sm:items-center"
            >
              <label className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-forest/50" />
                <span className="sr-only">Search crops</span>
                <input
                  name="q"
                  placeholder="Search tomato, ragi, mango…"
                  className="w-full border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink/40"
                />
              </label>
              <div className="hidden h-8 w-px bg-forest/10 sm:block" />
              <label className="flex items-center gap-2 rounded-xl px-3 py-2 sm:w-48">
                <MapPin className="h-4 w-4 shrink-0 text-forest/50" />
                <span className="sr-only">District</span>
                <select
                  name="district"
                  defaultValue=""
                  className="w-full cursor-pointer border-0 bg-transparent text-sm text-ink outline-none"
                >
                  <option value="">All districts</option>
                  {Object.keys(DISTRICTS).sort().map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit" className="mt-1 w-full sm:mt-0 sm:w-auto">
                Search crops <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-harvest" /> Verified seller profiles
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HandCoins className="h-3.5 w-3.5 text-harvest" /> Transparent price offers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-harvest" /> Contact shared only after acceptance
              </span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="animate-float rounded-3xl border border-white/20 bg-white/95 p-5 text-ink shadow-lift backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-leaf">Market snapshot</p>
                  <p className="font-display text-lg font-semibold text-forest">Sample mandi averages</p>
                </div>
                <Badge tone="harvest">SAMPLE</Badge>
              </div>
              <div className="mt-4 space-y-2.5">
                {snapshot.length > 0 ? (
                  snapshot.map((row) => (
                    <div key={row.cropName} className="flex items-center justify-between rounded-xl bg-canvas/80 px-3 py-2">
                      <div>
                        <p className="text-xs font-semibold text-forest">{row.cropName}</p>
                        <p className="text-[10px] text-ink/40">{row.markets} sampled markets</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-forest">{formatINR(row.modalPrice)}</p>
                        <p className="text-[9px] uppercase tracking-wide text-ink/40">per quintal</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl bg-canvas/80 px-3 py-6 text-center text-xs text-ink/50">
                    Price sample loading unavailable.
                  </p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3">
                <p className="text-[10px] text-ink/45">Illustrative data, not live prices.</p>
                <Link href="/market-prices" className="text-[11px] font-semibold text-leaf hover:underline">
                  View prices
                </Link>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 rounded-2xl border border-white/20 bg-forest/90 px-4 py-3 text-white shadow-lift backdrop-blur">
              <p className="text-[10px] uppercase tracking-wide text-white/55">Active listings</p>
              <p className="font-display text-2xl font-semibold text-harvest">{formatNumber(activeListings)}</p>
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/10 bg-[#0c2416]/55 backdrop-blur">
          <div className="container-page grid grid-cols-2 gap-4 py-5 sm:grid-cols-4">
            {[
              { value: farmerCount, label: "Farmer profiles" },
              { value: activeListings, label: "Live crop listings" },
              { value: districtRows.length, label: "Districts represented" },
              { value: "4", label: "Roles, one platform" }
            ].map((stat) => (
              <div key={stat.label} className="text-center sm:text-left">
                <p className="font-display text-xl font-semibold text-white sm:text-2xl">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-wide text-white/50">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section">
        <div className="container-page">
          <SectionHeading
            eyebrow="Shop by category"
            title="What is coming out of the fields this week"
            description="Vegetables, fruit, grains and pulses — listed by real farmer profiles with quantity, grade and pickup location."
            action={
              <Button href="/marketplace" variant="secondary" size="sm">
                Browse all crops <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_INFO.map((category) => (
              <Link
                key={category.slug}
                href={`/marketplace?category=${category.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="relative h-40 overflow-hidden bg-mist">
                  <SmartImage
                    src={category.image}
                    alt={category.name}
                    className="transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0f2417]/65 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                    <h3 className="font-display text-lg font-semibold text-white">{category.name}</h3>
                    <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-forest">
                      {categoryCounts.get(category.slug) ?? 0} crops
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-[11px] leading-snug text-ink/55">{category.description}</p>
                  <ArrowRight className="h-4 w-4 shrink-0 text-leaf transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Fresh listings"
            title="Straight from the farm gate"
            description="Every listing shows the farmer, village, grade and asking price up front. Make an offer when you are ready."
            action={
              <Button href="/marketplace" variant="secondary" size="sm">
                See marketplace <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {serialised.map((listing) => (
              <CropCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section">
        <div className="container-page">
          <SectionHeading
            eyebrow="How it works"
            title="A fair deal, in three clear steps"
            description="No hidden commission. No cold calls. The negotiation happens on the platform and both sides choose when to share contact details."
            align="center"
          />
          <div className="relative mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Sprout,
                title: "Farmers list the harvest",
                body: "Add the crop, quantity, grade, harvest date and pickup village. Upload a real photo or use a catalogue image."
              },
              {
                icon: MessageSquare,
                title: "Buyers make an offer",
                body: "Buyers propose a price and quantity. Farmers accept, decline or counter. Every step is recorded in the negotiation."
              },
              {
                icon: HandCoins,
                title: "Agree, then connect",
                body: "An accepted offer becomes an order. Only then are phone numbers revealed, with optional consented live location and chat."
              }
            ].map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
                <span className="absolute -top-3 left-6 rounded-full bg-harvest px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#3a2b00]">
                  Step {index + 1}
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mist text-forest">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-forest">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/60">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MARKET SNAPSHOT + ADVISOR */}
      <section className="bg-forest py-16 text-white sm:py-20">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">Market intelligence</p>
            <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Know the mandi before you commit.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Browse crop-wise mandi prices, compare nearby markets, and use the selling planner to estimate your net
              realisation after transport and commission.
            </p>
            <div className="mt-5 space-y-2.5 text-xs text-white/60">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                Every screen clearly labels sample versus live data.
              </p>
              <p className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                Connect a free data.gov.in key to switch on the AGMARKNET feed.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/market-prices" variant="harvest">
                Explore market prices <ArrowRight className="h-4 w-4" />
              </Button>
              <Button href="/market-prices#advisor" variant="ghost" className="text-white hover:bg-white/10">
                Open selling planner
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-harvest">Sample snapshot</p>
                <h3 className="font-display text-lg font-semibold text-white">Average modal price</h3>
              </div>
              <Badge tone="harvest">Not live</Badge>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/10 text-[10px] uppercase tracking-wide text-white/50">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Crop</th>
                    <th className="px-3 py-2 text-right font-semibold">Min</th>
                    <th className="px-3 py-2 text-right font-semibold">Modal</th>
                    <th className="px-3 py-2 text-right font-semibold">Max</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.map((row) => (
                    <tr key={row.cropName} className="border-t border-white/10">
                      <td className="px-3 py-2.5 font-medium text-white/85">{row.cropName}</td>
                      <td className="px-3 py-2.5 text-right text-white/55">{formatINR(row.minPrice)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-harvest">{formatINR(row.modalPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-white/55">{formatINR(row.maxPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-white/40">{MARKET_SOURCE_SAMPLE} Values are ₹ per quintal.</p>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section">
        <div className="container-page">
          <SectionHeading
            eyebrow="Beyond the trade"
            title="Move it. Store it. Keep it fresh."
            description="Book crop transport and cold storage from the same platform, so a good price does not get lost to logistics."
            action={
              <Button href="/transport" variant="secondary" size="sm">
                Explore services <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <ServiceCard
              image="/assets/transport/truck-1.jpg"
              icon={<Truck className="h-5 w-5" />}
              title="Crop-friendly transport"
              description="Mini trucks to refrigerated 22-footers. See capacity, service area and indicative ₹/km before you request."
              href="/transport"
              cta="Find transport"
              points={["Verified transport partners", "Request with pickup window", "Track booking status"]}
            />
            <ServiceCard
              image="/assets/storage/storage-1.jpg"
              icon={<Warehouse className="h-5 w-5" />}
              title="Cold storage & grain vaults"
              description="Hold produce until the price improves. Compare temperature range, available tonnes and monthly charges."
              href="/storage"
              cta="Find storage"
              points={["Cold rooms and dry warehouses", "Live capacity availability", "Book by crop and date"]}
            />
          </div>
        </div>
      </section>

      {/* STORIES */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Built around people"
            title="Technology that respects the farm"
            description="CropConnect is designed for low-bandwidth rural use, clear language and fair, consent-based contact sharing."
          />
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="grid grid-cols-2 gap-4">
              <div className="overflow-hidden rounded-2xl bg-mist">
                <div className="relative aspect-[4/5]">
                  <SmartImage src="/assets/people/story-1.jpg" alt="Indian farmer holding harvested crops" />
                </div>
                <div className="p-3">
                  <p className="text-xs font-semibold text-forest">Ravi Kumar · Mysuru</p>
                  <p className="text-[10px] text-ink/45">Vegetables, 6 acres</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl bg-mist">
                  <div className="relative aspect-[4/3]">
                    <SmartImage src="/assets/people/story-2.jpg" alt="Indian woman farmer in a field" />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-forest">Lakshmi Devi · Mandya</p>
                    <p className="text-[10px] text-ink/45">Women-led farm collective</p>
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl bg-mist">
                  <div className="relative aspect-[4/3]">
                    <SmartImage src="/assets/people/story-3.jpg" alt="Farmer tending young crops" />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-forest">Manjunath Gowda · Davanagere</p>
                    <p className="text-[10px] text-ink/45">Grains and pulses</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-forest/10 bg-canvas p-6 sm:p-8">
              <Badge tone="mist" className="self-start">
                <Store className="h-3 w-3" /> Illustrative farmer story
              </Badge>
              <blockquote className="mt-4 font-display text-xl leading-relaxed text-forest sm:text-2xl">
                “Earlier the trader decided the price after weighing. Here I see the offer, I can counter, and I
                decide whether the deal makes sense.”
              </blockquote>
              <p className="mt-4 text-sm font-semibold text-forest">Ravi Kumar</p>
              <p className="text-xs text-ink/50">Demo farmer profile · Hosakote, Mysuru</p>
              <p className="mt-4 text-[10px] leading-relaxed text-ink/40">
                Quotes on this page are illustrative persona content for the demonstration build, not verified
                testimonials from real users.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-forest/10 pt-4 text-center">
                <div>
                  <p className="font-display text-lg font-semibold text-forest">0%</p>
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Platform commission</p>
                </div>
                <div>
                  <p className="font-display text-lg font-semibold text-forest">4</p>
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Account roles</p>
                </div>
                <div>
                  <p className="font-display text-lg font-semibold text-forest">1:1</p>
                  <p className="text-[9px] uppercase tracking-wide text-ink/40">Price negotiation</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DATA + CTA */}
      <section className="container-page">
        <div className="overflow-hidden rounded-3xl bg-forest text-white">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">Transparency first</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
                No invented prices. No hidden phone numbers.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
                Mandi prices are either fetched from the official AGMARKNET feed or explicitly marked as sample
                data. Farmer phone numbers and GPS locations stay private until an offer is accepted and the farmer
                consents to sharing.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/register?role=farmer" variant="harvest">
                  Sell your harvest <ArrowRight className="h-4 w-4" />
                </Button>
                <Button href="/register?role=buyer" variant="ghost" className="text-white hover:bg-white/10">
                  Start buying
                </Button>
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-harvest" /> Privacy by design
              </p>
              <ul className="mt-3 space-y-2 text-xs text-white/60">
                <li className="flex gap-2"><span className="text-harvest">•</span> Phone revealed only to the two parties in an accepted order.</li>
                <li className="flex gap-2"><span className="text-harvest">•</span> Live location is opt-in, time-limited and revocable.</li>
                <li className="flex gap-2"><span className="text-harvest">•</span> Role-based access stops buyers seeing other buyers&apos; offers.</li>
                <li className="flex gap-2"><span className="text-harvest">•</span> Passwords hashed; sessions in httpOnly cookies.</li>
              </ul>
              <Link href="/about#data" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-harvest hover:underline">
                Read the data policy <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ServiceCard({
  image,
  icon,
  title,
  description,
  href,
  cta,
  points
}: {
  image: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  href: string;
  cta: string;
  points: string[];
}) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
      <div className="relative h-52 overflow-hidden bg-mist">
        <SmartImage src={image} alt={title} className="transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f2417]/70 via-transparent to-transparent" />
        <span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-xl bg-white/95 text-forest shadow">
          {icon}
        </span>
        <h3 className="absolute inset-x-4 bottom-4 font-display text-xl font-semibold text-white">{title}</h3>
      </div>
      <div className="p-5">
        <p className="text-sm leading-relaxed text-ink/60">{description}</p>
        <ul className="mt-3 space-y-1.5 text-xs text-ink/55">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-2">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-leaf" /> {point}
            </li>
          ))}
        </ul>
        <Button href={href} variant="secondary" size="sm" className="mt-4">
          {cta} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
