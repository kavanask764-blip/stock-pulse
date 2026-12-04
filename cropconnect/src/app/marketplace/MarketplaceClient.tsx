"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, SlidersHorizontal, Sprout } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { CropCard } from "@/components/crops/CropCard";
import { Badge, Button, EmptyState, Input, Select } from "@/components/ui";
import { apiFetch, formatApiError } from "@/lib/client";
import { DISTRICTS } from "@/lib/indian-markets";
import { SORT_OPTIONS } from "@/lib/constants";
import type { CropListing } from "@/types";

type Category = { id: string; name: string; slug: string; _count: { listings: number } };
type ListingResponse = {
  items: CropListing[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function MarketplaceClient() {
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<CropListing[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [district, setDistrict] = useState(searchParams.get("district") ?? "");
  const [quality, setQuality] = useState("");
  const [sort, setSort] = useState("recent");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    apiFetch<{ items: Category[] }>("/api/categories")
      .then((data) => setCategories(data.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, district, quality, sort, minPrice, maxPrice]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (category) params.set("category", category);
    if (district) params.set("district", district);
    if (quality) params.set("quality", quality);
    if (sort !== "recent") params.set("sort", sort);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    params.set("page", String(page));
    params.set("pageSize", "12");
    return params.toString();
  }, [debouncedSearch, category, district, quality, sort, minPrice, maxPrice, page]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch<ListingResponse>(`/api/crops?${queryString}`)
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setMeta({ total: data.total, page: data.page, totalPages: data.totalPages });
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
  }, [queryString, reload]);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    params.delete("pageSize");
    if (params.get("page") === "1") params.delete("page");
    window.history.replaceState(null, "", params.toString() ? `/marketplace?${params}` : "/marketplace");
  }, [queryString]);

  const reset = useCallback(() => {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setDistrict("");
    setQuality("");
    setSort("recent");
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
  }, []);

  const activeFilters = [
    category && categories.find((item) => item.slug === category)?.name,
    district,
    quality && `Grade ${quality}`,
    minPrice && `≥ ₹${minPrice}/kg`,
    maxPrice && `≤ ₹${maxPrice}/kg`
  ].filter(Boolean) as string[];

  return (
    <>
      <PageHero
        eyebrow="Marketplace"
        title="Fresh crops, direct from Indian farms"
        description="Browse active listings with up-front quantity, grade and asking price. Sign in as a buyer to negotiate directly with the farmer."
        breadcrumb={[
          { href: "/", label: "Home" },
          { href: "/marketplace", label: "Marketplace" }
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="harvest" className="bg-white/95">No middlemen</Badge>
          <Badge tone="leaf" className="bg-white/95">Verified profiles</Badge>
          <Badge tone="outline" className="border-white/25 bg-white/10 text-white">
            {meta.total} listings
          </Badge>
        </div>
      </PageHero>

      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              className="mb-3 flex w-full items-center justify-between rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm font-semibold text-forest shadow-sm lg:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" /> Filters
              </span>
              <span className="text-xs text-ink/45">{activeFilters.length ? `${activeFilters.length} active` : "None"}</span>
            </button>

            <div className={`${showFilters ? "block" : "hidden"} rounded-2xl border border-forest/10 bg-white p-4 shadow-card lg:block`}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                  <Filter className="h-4 w-4" /> Filters
                </p>
                {activeFilters.length > 0 && (
                  <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf hover:underline">
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>

              <div className="mt-4">
                <label htmlFor="market-search" className="label">Search</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/40" />
                  <Input
                    id="market-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Crop, village, district"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="mt-4">
                <p className="label">Category</p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setCategory("")}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      !category ? "bg-mist text-forest" : "text-ink/60 hover:bg-mist/50"
                    }`}
                  >
                    <span>All categories</span>
                    <span className="text-[10px] text-ink/35">{categories.reduce((sum, item) => sum + item._count.listings, 0)}</span>
                  </button>
                  {categories.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.slug)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        category === item.slug ? "bg-mist text-forest" : "text-ink/60 hover:bg-mist/50"
                      }`}
                    >
                      <span>{item.name}</span>
                      <span className="text-[10px] text-ink/35">{item._count.listings}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="market-district" className="label">District</label>
                  <Select id="market-district" value={district} onChange={(event) => setDistrict(event.target.value)}>
                    <option value="">All districts</option>
                    {Object.keys(DISTRICTS).sort().map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="market-quality" className="label">Quality grade</label>
                  <Select id="market-quality" value={quality} onChange={(event) => setQuality(event.target.value)}>
                    <option value="">Any grade</option>
                    <option value="A">Grade A</option>
                    <option value="B">Grade B</option>
                    <option value="C">Grade C</option>
                  </Select>
                </div>
                <div>
                  <p className="label">Price range (₹/kg)</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Min"
                      value={minPrice}
                      onChange={(event) => setMinPrice(event.target.value)}
                      aria-label="Minimum price per kg"
                    />
                    <span className="text-ink/30">–</span>
                    <Input
                      type="number"
                      min="0"
                      placeholder="Max"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                      aria-label="Maximum price per kg"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <div>
            <div className="flex flex-col gap-3 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink/55">
                {loading ? (
                  "Finding fresh listings…"
                ) : (
                  <>
                    <span className="font-semibold text-forest">{meta.total}</span> crop{meta.total === 1 ? "" : "s"} found
                    {debouncedSearch ? ` for “${debouncedSearch}”` : ""}
                  </>
                )}
              </p>
              <div className="flex items-center gap-2">
                <label htmlFor="sort" className="text-[11px] font-medium text-ink/45">Sort by</label>
                <Select
                  id="sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-9 w-auto min-w-[9rem] py-1.5 text-xs"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {activeFilters.map((filter) => (
                  <Badge key={filter} tone="mist">{filter}</Badge>
                ))}
                <button type="button" onClick={reset} className="text-[10px] font-semibold text-leaf hover:underline">
                  Clear all
                </button>
              </div>
            )}

            {error ? (
              <EmptyState
                title="Could not load listings"
                description={error}
                className="mt-5"
                action={<Button variant="secondary" onClick={() => setReload((value) => value + 1)}>Try again</Button>}
              />
            ) : loading ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
                    <div className="skeleton aspect-[4/3] rounded-none" />
                    <div className="space-y-3 p-4">
                      <div className="skeleton h-4 w-2/3" />
                      <div className="skeleton h-3 w-full" />
                      <div className="skeleton h-3 w-4/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                title="No crops match those filters"
                description="Try a wider district, a different grade, or clear the search. New harvests are listed every day."
                icon={<Sprout className="h-6 w-6" />}
                className="mt-5"
                action={<Button variant="secondary" onClick={reset}>Clear filters</Button>}
              />
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <CropCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}

            {!loading && meta.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Previous
                </Button>
                <span className="px-2 text-xs text-ink/55">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((value) => Math.min(meta.totalPages, value + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
