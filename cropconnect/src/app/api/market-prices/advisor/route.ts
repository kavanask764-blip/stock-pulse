import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/api";
import { latestSamplePrices } from "@/lib/market-data";
import { DISTRICTS } from "@/lib/indian-markets";
import { haversineKm } from "@/lib/utils";

export const dynamic = "force-dynamic";

function findDistrict(input: string) {
  const normalized = input.trim().toLowerCase();
  const exact = Object.entries(DISTRICTS).find(([name]) => name.toLowerCase() === normalized);
  if (exact) return { name: exact[0], ...exact[1] };
  const partial = Object.entries(DISTRICTS).find(([name]) =>
    name.toLowerCase().includes(normalized) || normalized.includes(name.toLowerCase())
  );
  return partial ? { name: partial[0], ...partial[1] } : null;
}

export async function GET(request: NextRequest) {
  try {
    const cropName = request.nextUrl.searchParams.get("cropName")?.trim();
    const districtInput = request.nextUrl.searchParams.get("district")?.trim();
    const quantity = Number(request.nextUrl.searchParams.get("quantity") || 0);
    if (!cropName) throw new ApiError("Select a crop.", 422);
    if (!districtInput) throw new ApiError("Select your district.", 422);
    if (!Number.isFinite(quantity) || quantity <= 0) throw new ApiError("Enter a quantity in quintals.", 422);
    if (quantity > 100000) throw new ApiError("Quantity is too large for this planner.", 422);

    const district = findDistrict(districtInput);
    if (!district) {
      throw new ApiError(
        `We do not have coordinates for "${districtInput}" in the planning tool yet. Choose a nearby listed district.`,
        422
      );
    }

    const { items, date } = await latestSamplePrices({ cropName });
    if (!items.length) throw new ApiError("No sample price rows exist for this crop.", 404);

    const transportRatePerKmQuintal = 4.5;
    const loadingCharge = 150;
    const commissionRate = 0.02;
    const hamaliRate = 0.015;

    const opportunities = items.map((row) => {
      const straightKm =
        row.lat != null && row.lng != null
          ? haversineKm(
              { lat: district.lat, lng: district.lng },
              { lat: row.lat, lng: row.lng }
            )
          : null;
      const roadKm = straightKm != null ? Math.round(straightKm * 1.25) : null;
      const gross = row.modalPrice * quantity;
      const transportCost = roadKm != null ? Math.round(roadKm * transportRatePerKmQuintal * quantity) + loadingCharge : null;
      const commission = Math.round(gross * commissionRate);
      const hamali = Math.round(gross * hamaliRate);
      const totalCosts = (transportCost ?? 0) + commission + hamali;
      const net = gross - totalCosts;
      return {
        marketName: row.marketName,
        district: row.district,
        state: row.state,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
        modalPrice: row.modalPrice,
        distanceKm: roadKm,
        gross,
        transportCost,
        commission,
        hamali,
        totalCosts,
        estimatedNet: net,
        netPerQuintal: Math.round(net / quantity)
      };
    });

    const withDistance = opportunities.filter((o) => o.distanceKm != null && o.distanceKm <= 500);
    const ranked = (withDistance.length ? withDistance : opportunities)
      .sort((a, b) => b.estimatedNet - a.estimatedNet)
      .slice(0, 8);

    return ok({
      cropName,
      district: district.name,
      quantityQuintals: quantity,
      date,
      mode: "SAMPLE",
      notice:
        "Planning estimate based on the bundled sample mandi dataset and simplified cost assumptions. Verify live prices and transport quotes before selling. No profit is guaranteed.",
      assumptions: [
        `Transport: ₹${transportRatePerKmQuintal}/km per quintal using an estimated road distance (straight-line × 1.25).`,
        `Loading: ₹${loadingCharge} fixed.`,
        `Mandi commission: ${commissionRate * 100}% of gross.`,
        `Hamali/weighing: ${hamaliRate * 100}% of gross.`,
        "Does not include grading, packaging, unloading or waiting charges."
      ],
      opportunities: ranked
    });
  } catch (error) {
    return handleApiError(error);
  }
}
