"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Database,
  Filter,
  RotateCcw,
  Search,
  TrendingUp
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { DataNotice } from "@/components/layout/DataNotice";
import { SellAdvisor } from "@/components/market/SellAdvisor";
import { PriceTrendChart, type TrendPoint } from "@/components/market/PriceTrendChart";
import { Badge, Button, EmptyState, Field, Select, Spinner, StatCard } from "@/components/ui";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import type { MarketPriceRow } from "@/types";

type MarketsMeta = {
  crops: string[];
  markets: Array<{ name: string; district: string; state: string }>;
  districts: string[];
  date: string | null;
  mode: "SAMPLE";
};

type PriceResponse = {
  items: MarketPriceRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  mode: "LIVE" | "SAMPLE";
  source: string;
  notice: string;
  latestDate: string | null;
  liveCapable: boolean;
};

type TrendResponse = {
  cropName?: string;
  points: TrendPoint[];
  mode: "SAMPLE";
  source?: string;
  notice: string;
};

const CATEGORIES = ["Vegetables", "Fruits", "Grains", "Pulses"];

export default function MarketPricesPage() {
  const [meta, setMeta] = useState<MarketsMeta | null>(null);
  const [data, setData] = useState<PriceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cropName, setCropName] = useState("");
  const [district, setDistrict] = useState("");
  const [market, setMarket] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  const [trendCrop, setTrendCrop] = useState("Tomato");
  const [trendDays, setTrendDays] = useState("30");
  const [trend, setTrend] = useState<TrendResponse | null>(null);
  const [trendLoading, setTrendLoading] = useState(false);

  useEffect(() => {
    apiFetch<MarketsMeta>("/api/market-prices/markets")
      .then(setMeta)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ limit: "60", page: String(page) });
    if (cropName) params.set("cropName", cropName);
    if (district) params.set("district", district);
    if (market) params.set("market", market);
    if (category) params.set("category", category);
    apiFetch<PriceResponse>(`/api/market-prices?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(formatApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cropName, district, market, category, page]);

  useEffect(() => {
    let cancelled = false;
    setTrendLoading(true);
    const params = new URLSearchParams({ cropName: trendCrop, days: trendDays });
    apiFetch<TrendResponse>(`/api/market-prices/trends?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setTrend(result);
      })
      .catch(() => {
        if (!cancelled) setTrend({ points: [], mode: "SAMPLE", notice: "Trend could not be loaded." });
      })
      .finally(() => {
        if (!cancelled) setTrendLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trendCrop, trendDays]);

  const marketOptions = useMemo(() => {
    if (!meta) return [];
    return meta.markets.filter((item) => !district || item.district === district);
  }, [meta, district]);

  const stats = useMemo(() => {
    if (!data?.items.length) return { average: 0, high: data?.items[0], range: 0 };
    const average = Math.round(data.items.reduce((sum, row) => sum + row.modalPrice, 0) / data.items.length);
    const high = [...data.items].sort((a, b) => b.modalPrice - a.modalPrice)[0];
    const range = Math.max(...data.items.map((row) => row.maxPrice)) - Math.min(...data.items.map((row) => row.minPrice));
    return { average, high, range };
  }, [data]);

  const reset = () => {
    setCropName("");
    setDistrict("");
    setMarket("");
    setCategory("");
    setPage(1);
  };

  return (
    <>
      <PageHero
        eyebrow="Market intelligence"
        title="Mandi prices, without the guesswork"
        description="Compare crop-wise prices across Indian mandis. Live AGMARKNET data is used when a data.gov.in key is configured; otherwise every row is clearly labelled sample data."
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/market-prices", label: "Market prices" }
        ]}
      >
        <div className="flex flex-wrap gap-2">
          {data && (
            <Badge tone={data.mode === "LIVE" ? "leaf" : "harvest"} className="bg-white/95">
              {data.mode === "LIVE" ? "LIVE feed" : "SAMPLE DATA"}
            </Badge>
          )}
          <Badge tone="outline" className="border-white/25 bg-white/10 text-white">
            {data ? `${formatNumber(data.total)} rows` : "Loading"}
          </Badge>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Rows in view"
            value={data ? formatNumber(data.total) : "—"}
            hint={data ? `Page ${data.page} of ${data.totalPages}` : "Fetching sample dataset"}
            icon={<Database className="h-4 w-4" />}
          />
          <StatCard
            label="Average modal price"
            value={data ? formatINR(stats.average) : "—"}
            hint="₹ per quintal, current page"
            tone="white"
            icon={<BarChart3 className="h-4 w-4" />}
          />
          <StatCard
            label="Highest modal"
            value={stats.high ? formatINR(stats.high.modalPrice) : "—"}
            hint={stats.high ? `${stats.high.cropName} · ${stats.high.marketName}` : "—"}
            tone="harvest"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <StatCard
            label="Price spread"
            value={data ? formatINR(stats.range) : "—"}
            hint="Max minus min across visible rows"
            tone="white"
            icon={<Filter className="h-4 w-4" />}
          />
        </div>

        <DataNotice
          className="mt-5"
          mode={data?.mode ?? "SAMPLE"}
          source={data?.source}
          notice={data?.notice}
          latestDate={data?.latestDate}
        />

        <div className="mt-6 rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
              <Filter className="h-4 w-4" /> Filter prices
            </p>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf hover:underline">
              <RotateCcw className="h-3 w-3" /> Reset filters
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Crop" htmlFor="price-crop">
              <Select
                id="price-crop"
                value={cropName}
                onChange={(event) => {
                  setCropName(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All crops</option>
                {(meta?.crops ?? []).map((crop) => (
                  <option key={crop} value={crop}>{crop}</option>
                ))}
              </Select>
            </Field>
            <Field label="District" htmlFor="price-district">
              <Select
                id="price-district"
                value={district}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  setMarket("");
                  setPage(1);
                }}
              >
                <option value="">All districts</option>
                {(meta?.districts ?? []).map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Market" htmlFor="price-market">
              <Select
                id="price-market"
                value={market}
                onChange={(event) => {
                  setMarket(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All markets</option>
                {marketOptions.map((item) => (
                  <option key={`${item.name}-${item.district}`} value={item.name}>{item.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Category" htmlFor="price-category">
              <Select
                id="price-category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_0.75fr]">
          <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
              <div>
                <h2 className="font-display text-base font-semibold text-forest">Crop-wise mandi prices</h2>
                <p className="text-[10px] text-ink/40">₹ per quintal · {data?.latestDate ? `as of ${formatDate(data.latestDate)}` : "loading dates"}</p>
              </div>
              {data && <Badge tone={data.mode === "LIVE" ? "leaf" : "harvest"}>{data.mode === "LIVE" ? "Live" : "Sample"}</Badge>}
            </div>

            {loading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="skeleton h-10 w-full" />
                ))}
              </div>
            ) : error ? (
              <EmptyState title="Could not load prices" description={error} className="m-4" />
            ) : data && data.items.length === 0 ? (
              <EmptyState
                title="No price rows match these filters"
                description="Try clearing the market or district filter."
                className="m-4"
                action={<Button size="sm" variant="secondary" onClick={reset}>Reset filters</Button>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-canvas/80 text-[10px] uppercase tracking-wide text-ink/45">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Crop</th>
                      <th className="px-4 py-2.5 font-semibold">Market</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Min</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Modal</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Max</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.items.map((row) => (
                      <tr key={row.id ?? `${row.cropName}-${row.marketName}-${row.date}`} className="border-t border-forest/5 transition hover:bg-mist/30">
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-forest">{row.cropName}</p>
                          <p className="text-[10px] text-ink/40">{row.category}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-ink/75">{row.marketName}</p>
                          <p className="text-[10px] text-ink/40">{row.district}, {row.state}</p>
                        </td>
                        <td className="px-3 py-2.5 text-right text-ink/55">{formatINR(row.minPrice)}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-forest">{formatINR(row.modalPrice)}</td>
                        <td className="px-3 py-2.5 text-right text-ink/55">{formatINR(row.maxPrice)}</td>
                        <td className="px-4 py-2.5 text-right text-[10px] text-ink/45">{formatDate(row.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 border-t border-forest/10 px-4 py-3">
                <p className="text-[11px] text-ink/45">Page {data.page} of {data.totalPages}</p>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                    Previous
                  </Button>
                  <Button variant="secondary" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((value) => value + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                    <TrendingUp className="h-4 w-4 text-leaf" /> Price trend
                  </p>
                  <p className="text-[10px] text-ink/40">Illustrative sample series</p>
                </div>
                <Badge tone="harvest">Not live</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Select value={trendCrop} onChange={(event) => setTrendCrop(event.target.value)} className="h-9 py-1.5 text-xs" aria-label="Trend crop">
                  {(meta?.crops ?? ["Tomato", "Onion", "Ragi"]).map((crop) => (
                    <option key={crop} value={crop}>{crop}</option>
                  ))}
                </Select>
                <Select value={trendDays} onChange={(event) => setTrendDays(event.target.value)} className="h-9 py-1.5 text-xs" aria-label="Trend period">
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                </Select>
              </div>
              <div className="mt-3">
                {trendLoading ? (
                  <div className="flex h-[280px] items-center justify-center">
                    <Spinner />
                  </div>
                ) : (
                  <PriceTrendChart points={trend?.points ?? []} />
                )}
              </div>
              <div className="flex items-center justify-between border-t border-forest/10 pt-2.5 text-[10px] text-ink/40">
                <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {trendDays} days</span>
                <span>Modal, min and max</span>
              </div>
              {trend?.notice && <p className="mt-2 text-[10px] leading-relaxed text-ink/40">{trend.notice}</p>}
            </div>

            <div className="rounded-2xl border border-harvest/40 bg-harvest/10 p-4">
              <p className="text-xs font-bold text-[#6b5000]">How to read this page</p>
              <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink/60">
                <li>• <strong>Modal</strong> is the most common traded price in the mandi.</li>
                <li>• Minimum and maximum show the day&apos;s reported range.</li>
                <li>• All values are ₹ per quintal (1 quintal = 100 kg).</li>
                <li>• Sample rows are illustrative and are never presented as live.</li>
              </ul>
              <a href="#advisor" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6b5000] hover:underline">
                Plan where to sell <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <section className="mt-10">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow mb-1">Selling planner</p>
              <h2 className="font-display text-xl font-semibold text-forest sm:text-2xl">Where should I sell my crops?</h2>
              <p className="mt-1 max-w-2xl text-sm text-ink/55">
                Estimate net realisation at nearby mandis after transport, commission and hamali. Transparent
                assumptions, clearly labelled sample prices, no profit guarantee.
              </p>
            </div>
            <Badge tone="harvest" className="self-start">Planning tool · SAMPLE</Badge>
          </div>
          <SellAdvisor />
        </section>

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-[10px] text-ink/35">
          <Search className="h-3 w-3" /> Need a live feed? Add a free data.gov.in API key as
          <code className="rounded bg-forest/5 px-1">DATA_GOV_IN_API_KEY</code> in the server environment.
        </p>
      </div>
    </>
  );
}
