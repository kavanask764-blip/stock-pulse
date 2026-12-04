import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api";
import { DISTRICTS } from "@/lib/indian-markets";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const latest = await prisma.marketPrice.findFirst({
      where: { isSample: true },
      orderBy: { date: "desc" },
      select: { date: true }
    });
    if (!latest) return ok({ crops: [], markets: [], date: null });

    const rows = await prisma.marketPrice.findMany({
      where: { isSample: true, date: latest.date },
      select: { cropName: true, category: true, marketName: true, district: true, state: true, minPrice: true, maxPrice: true, modalPrice: true },
      distinct: ["cropName", "marketName"],
      orderBy: { cropName: "asc" }
    });

    const crops = [...new Set(rows.map((row) => row.cropName))].sort();
    const markets = [...new Set(rows.map((row) => `${row.marketName}|${row.district}|${row.state}`))]
      .map((key) => {
        const [name, district, state] = key.split("|");
        return { name, district, state };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const districts = [...new Set([...Object.keys(DISTRICTS), ...rows.map((row) => row.district)])].sort();

    return ok({ crops, markets, districts, date: latest.date, mode: "SAMPLE" });
  } catch (error) {
    return handleApiError(error);
  }
}
