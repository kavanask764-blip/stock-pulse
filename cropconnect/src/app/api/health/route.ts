import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      app: "CropConnect",
      database: "connected",
      marketDataMode: process.env.DATA_GOV_IN_API_KEY ? "LIVE_CAPABLE" : "SAMPLE",
      timestamp: new Date().toISOString()
    });
  } catch {
    return NextResponse.json({ status: "degraded", database: "unavailable" }, { status: 503 });
  }
}
