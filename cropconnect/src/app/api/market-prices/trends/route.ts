import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const cropName = request.nextUrl.searchParams.get("cropName")?.trim();
    const marketName = request.nextUrl.searchParams.get("market")?.trim();
    const days = Math.min(90, Math.max(7, Number(request.nextUrl.searchParams.get("days") || 30)));
    if (!cropName) {
      return ok({
        points: [],
        mode: "SAMPLE",
        notice: "Choose a crop to view its sample trend."
      });
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows = await prisma.marketPrice.findMany({
      where: {
        cropName,
        isSample: true,
        date: { gte: since },
        ...(marketName ? { marketName } : {})
      },
      select: { date: true, modalPrice: true, minPrice: true, maxPrice: true, marketName: true },
      orderBy: { date: "asc" }
    });

    const byDate = new Map<string, { modal: number[]; min: number[]; max: number[] }>();
    for (const row of rows) {
      const key = row.date.toISOString().slice(0, 10);
      const bucket = byDate.get(key) ?? { modal: [], min: [], max: [] };
      bucket.modal.push(row.modalPrice);
      bucket.min.push(row.minPrice);
      bucket.max.push(row.maxPrice);
      byDate.set(key, bucket);
    }
    const avg = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    const points = [...byDate.entries()].map(([date, bucket]) => ({
      date,
      modal: avg(bucket.modal),
      min: avg(bucket.min),
      max: avg(bucket.max)
    }));

    return ok({
      cropName,
      marketName: marketName ?? "All sampled markets",
      points,
      mode: "SAMPLE",
      source: "Illustrative trend built from the bundled sample dataset",
      notice:
        "This chart is not live. It shows a bundled sample series for interface demonstration until enough AGMARKNET history is stored."
    });
  } catch (error) {
    return handleApiError(error);
  }
}
