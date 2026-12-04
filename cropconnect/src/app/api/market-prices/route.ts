import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api";
import { fetchAgmarknet, latestSamplePrices } from "@/lib/market-data";
import { CROP_BASE_PRICES } from "@/lib/indian-markets";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cropName = searchParams.get("cropName")?.trim() || undefined;
    const marketName = searchParams.get("market")?.trim() || searchParams.get("marketName")?.trim() || undefined;
    const district = searchParams.get("district")?.trim() || undefined;
    const state = searchParams.get("state")?.trim() || undefined;
    const category = searchParams.get("category")?.trim() || undefined;
    const limit = Math.min(500, Math.max(1, Number(searchParams.get("limit") || 60)));
    const page = Math.max(1, Number(searchParams.get("page") || 1));

    const live = cropName || process.env.DATA_GOV_IN_API_KEY ? await fetchAgmarknet(cropName) : null;
    let items;
    let mode: "LIVE" | "SAMPLE" = "SAMPLE";
    let source = "Bundled sample dataset";
    let notice = "Sample data is included for demonstration. It is not live market data.";
    let latestDate: string | null = null;

    if (live && live.items.length > 0) {
      mode = "LIVE";
      source = "AGMARKNET · data.gov.in";
      notice = live.notice ?? "Live mandi prices from the official source.";
      items = live.items.map((row) => ({
        ...row,
        category: row.category || CROP_BASE_PRICES[row.cropName]?.category || "Other"
      }));
      latestDate = items[0]?.date ? String(items[0].date) : null;
    } else {
      const sample = await latestSamplePrices({ cropName, marketName, district, state, category });
      items = sample.items;
      latestDate = sample.date ? sample.date.toISOString() : null;
      if (live?.notice) notice = live.notice;
    }

    if (district) items = items.filter((row) => row.district.toLowerCase().includes(district.toLowerCase()));
    if (state) items = items.filter((row) => row.state.toLowerCase().includes(state.toLowerCase()));
    if (marketName) items = items.filter((row) => row.marketName.toLowerCase().includes(marketName.toLowerCase()));
    if (category) items = items.filter((row) => row.category.toLowerCase() === category.toLowerCase());

    items.sort((a, b) => a.cropName.localeCompare(b.cropName) || a.modalPrice - b.modalPrice);
    const total = items.length;
    const paged = items.slice((page - 1) * limit, (page - 1) * limit + limit);

    return ok({
      items: paged,
      total,
      page,
      pageSize: limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      mode,
      source,
      notice,
      latestDate,
      liveCapable: Boolean(process.env.DATA_GOV_IN_API_KEY)
    });
  } catch (error) {
    return handleApiError(error);
  }
}
