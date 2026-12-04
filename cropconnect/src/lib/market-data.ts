import { prisma } from "./prisma";
import { MARKETS, type Market } from "./indian-markets";

export type PriceRow = {
  id?: string;
  cropName: string;
  category: string;
  marketName: string;
  district: string;
  state: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  date: string | Date;
  source: string;
  isSample: boolean;
  lat?: number | null;
  lng?: number | null;
};

type LiveResult = {
  items: PriceRow[];
  notice?: string;
  error?: string;
};

const globalCache = globalThis as unknown as {
  __ccAgmarkCache?: Map<string, { at: number; result: LiveResult }>;
};
const cache = globalCache.__ccAgmarkCache ?? new Map();
globalCache.__ccAgmarkCache = cache;

const DATA_GOV_RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070";
const CACHE_MS = 10 * 60 * 1000;

function number(value: unknown) {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Fetches the official Agmarknet daily mandi price resource via data.gov.in.
 * Returns null when no API key is configured. Errors are surfaced honestly so
 * the UI can fall back to clearly-labelled sample data.
 */
export async function fetchAgmarknet(cropName?: string): Promise<LiveResult | null> {
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (!key) return null;

  const cacheKey = cropName || "__all__";
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.result;

  try {
    const params = new URLSearchParams({
      "api-key": key,
      format: "json",
      limit: "1000",
      offset: "0"
    });
    if (cropName) params.set("filters[commodity]", cropName);

    const response = await fetch(`https://api.data.gov.in/resource/${DATA_GOV_RESOURCE}?${params}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 600 }
    });
    if (!response.ok) throw new Error(`data.gov.in responded ${response.status}`);
    const json = await response.json();
    const records: Array<Record<string, string>> = json.records ?? [];

    const items: PriceRow[] = records
      .map((record) => {
        const marketName = record.market ?? "";
        const matched = matchMarket(marketName);
        return {
          cropName: record.commodity ?? "",
          category: "",
          marketName,
          district: record.district ?? "",
          state: record.state ?? "",
          minPrice: number(record.min_price),
          maxPrice: number(record.max_price),
          modalPrice: number(record.modal_price),
          unit: "₹/quintal",
          date: record.arrival_date ?? "",
          source: "AGMARKNET (data.gov.in)",
          isSample: false,
          lat: matched?.lat,
          lng: matched?.lng
        };
      })
      .filter((row) => row.cropName && row.modalPrice > 0);

    const result: LiveResult = {
      items,
      notice: items.length
        ? "Live rows fetched from the Government of India AGMARKNET API. Availability and delay depend on the source portal."
        : "AGMARKNET returned no matching rows for this filter. Showing sample data instead."
    };
    cache.set(cacheKey, { at: Date.now(), result });
    return result;
  } catch (error) {
    const result: LiveResult = {
      items: [],
      notice: "The AGMARKNET feed could not be reached. Showing clearly-labelled sample data instead.",
      error: error instanceof Error ? error.message : "Unknown market API error"
    };
    cache.set(cacheKey, { at: Date.now(), result });
    return result;
  }
}

export function matchMarket(name: string): Market | undefined {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z]/g, "").replace(/(apmc|market|mandi|yard|central)/g, "");
  const target = normalize(name);
  return MARKETS.find((market) => {
    const candidate = normalize(market.name);
    return candidate.includes(target) || target.includes(candidate);
  });
}

export async function latestSamplePrices(filters: {
  cropName?: string;
  marketName?: string;
  category?: string;
  state?: string;
  district?: string;
}) {
  const where: Record<string, unknown> = { isSample: true };
  if (filters.cropName) where.cropName = filters.cropName;
  if (filters.marketName) where.marketName = filters.marketName;
  if (filters.category) where.category = filters.category;
  if (filters.state) where.state = filters.state;
  if (filters.district) where.district = filters.district;

  const latest = await prisma.marketPrice.findFirst({
    where,
    orderBy: { date: "desc" },
    select: { date: true }
  });
  if (!latest) return { items: [] as PriceRow[], date: null };

  const items = await prisma.marketPrice.findMany({
    where: { ...where, date: latest.date },
    orderBy: [{ cropName: "asc" }, { marketName: "asc" }],
    take: 600
  });
  return { items: items as PriceRow[], date: latest.date };
}
