import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.cropCategory.findMany({
      include: { _count: { select: { listings: true } } },
      orderBy: { name: "asc" }
    });
    return ok({ items: categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { requireUser, parseBody } = await import("@/lib/api");
    await requireUser(["ADMIN"]);
    const { z } = await import("zod");
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
      description: z.string().trim().max(300).optional(),
      imageUrl: z.string().trim().max(500).optional()
    });
    const input = await parseBody(request, schema);
    const category = await prisma.cropCategory.create({ data: input });
    return ok(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
