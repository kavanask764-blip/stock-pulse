import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { cropSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { haversineKm } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category")?.trim();
    const district = searchParams.get("district")?.trim();
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 0);
    const quality = searchParams.get("quality")?.trim();
    const sort = searchParams.get("sort") ?? "recent";
    const farmerId = searchParams.get("farmerId")?.trim();
    const mine = searchParams.get("mine") === "1";
    const status = searchParams.get("status")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 12)));
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));

    const user = await getCurrentUser();
    if (mine && !user) throw new ApiError("Sign in to view your listings.", 401);

    const where: Record<string, unknown> = {};
    if (mine && user) {
      where.farmerId = user.id;
    } else {
      where.status = status && status !== "ALL" ? status : "ACTIVE";
    }
    if (farmerId) where.farmerId = farmerId;
    if (q) {
      where.OR = [
        { cropName: { contains: q } },
        { district: { contains: q } },
        { village: { contains: q } },
        { description: { contains: q } }
      ];
    }
    if (district) where.district = district;
    if (quality) where.quality = quality;
    if (minPrice || maxPrice) {
      where.expectedPrice = {
        ...(minPrice ? { gte: minPrice } : {}),
        ...(maxPrice ? { lte: maxPrice } : {})
      };
    }
    if (category) {
      const cat = await prisma.cropCategory.findFirst({
        where: { OR: [{ id: category }, { slug: category }, { name: category }] }
      });
      if (cat) where.categoryId = cat.id;
    }

    const orderBy =
      sort === "price-asc"
        ? { expectedPrice: "asc" as const }
        : sort === "price-desc"
          ? { expectedPrice: "desc" as const }
          : { createdAt: "desc" as const };

    const [items, total] = await Promise.all([
      prisma.cropListing.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          farmer: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              createdAt: true,
              farmerProfile: {
                select: { village: true, district: true, state: true, bio: true }
              }
            }
          },
          _count: { select: { offers: true } }
        }
      }),
      prisma.cropListing.count({ where })
    ]);

    let reference: { lat: number; lng: number } | null = null;
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      reference = { lat, lng };
    } else if (user?.farmerProfile?.farmLat && user.farmerProfile.farmLng) {
      reference = { lat: user.farmerProfile.farmLat, lng: user.farmerProfile.farmLng };
    }

    let mapped = items.map((item) => {
      const distanceKm =
        reference && item.lat !== null && item.lng !== null
          ? Math.round(haversineKm(reference, { lat: item.lat, lng: item.lng }) * 10) / 10
          : null;
      return { ...item, lat: undefined, lng: undefined, distanceKm };
    });

    if (sort === "nearest") {
      mapped = mapped.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }

    return ok({ items: mapped, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
  } catch (error) {
    return handleApiError(error);
  }
}

function safeImageUrl(value: string | undefined) {
  if (!value) return null;
  if (value.startsWith("/uploads/") || value.startsWith("/assets/")) return value;
  throw new ApiError("Upload a valid crop image.", 422);
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(["FARMER"]);
    const input = await parseBody(request, cropSchema);
    const category = await prisma.cropCategory.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new ApiError("Crop category not found.", 404);
    if (input.harvestDate > new Date(Date.now() + 1000 * 60 * 60 * 24 * 365)) {
      throw new ApiError("Harvest date looks invalid.", 422);
    }

    const listing = await prisma.cropListing.create({
      data: {
        farmerId: user.id,
        categoryId: category.id,
        cropName: input.cropName,
        imageUrl: safeImageUrl(input.imageUrl),
        description: input.description,
        quantity: input.quantity,
        unit: input.unit,
        expectedPrice: input.expectedPrice,
        quality: input.quality,
        harvestDate: input.harvestDate,
        village: input.village,
        district: input.district,
        state: input.state,
        pickupLocation: input.pickupLocation,
        lat: input.lat ?? user.farmerProfile?.farmLat ?? null,
        lng: input.lng ?? user.farmerProfile?.farmLng ?? null,
        status: input.status ?? "ACTIVE"
      },
      include: { category: true }
    });

    return ok(listing, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
