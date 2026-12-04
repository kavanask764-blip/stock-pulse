import { handleApiError, ok, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser(["ADMIN"]);

    const [
      usersByRole,
      listingTotals,
      listingsByCategoryRaw,
      ordersByStatus,
      recentUsers,
      recentListings,
      recentOrders,
      transportCount,
      storageCount,
      categories,
      orders
    ] = await Promise.all([
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.cropListing.aggregate({ _count: { _all: true }, _sum: { quantity: true } }),
      prisma.cropListing.groupBy({ by: ["categoryId"], _count: { _all: true }, _sum: { quantity: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 8
      }),
      prisma.cropListing.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true, cropName: true, quantity: true, unit: true, expectedPrice: true, status: true,
          createdAt: true, district: true,
          farmer: { select: { name: true } },
          category: { select: { name: true } }
        }
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true, reference: true, quantity: true, agreedPrice: true, totalAmount: true,
          status: true, createdAt: true,
          listing: { select: { cropName: true } },
          farmer: { select: { name: true } },
          buyer: { select: { name: true } }
        }
      }),
      prisma.transportProvider.count(),
      prisma.storageProvider.count(),
      prisma.cropCategory.findMany({
        include: { _count: { select: { listings: true } } },
        orderBy: { name: "asc" }
      }),
      prisma.order.findMany({ select: { createdAt: true, totalAmount: true, quantity: true, status: true } })
    ]);

    const categoryMap = new Map(categories.map((cat) => [cat.id, cat.name]));
    const listingsByCategory = listingsByCategoryRaw.map((row) => ({
      category: categoryMap.get(row.categoryId) ?? "Other",
      count: row._count._all,
      quantity: row._sum.quantity ?? 0
    }));

    const monthly = new Map<string, { month: string; orders: number; value: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthly.set(key, { month: d.toLocaleDateString("en-IN", { month: "short" }), orders: 0, value: 0 });
    }
    for (const order of orders) {
      const key = `${order.createdAt.getFullYear()}-${String(order.createdAt.getMonth() + 1).padStart(2, "0")}`;
      const row = monthly.get(key);
      if (row) {
        row.orders += 1;
        row.value += order.totalAmount;
      }
    }

    const totalListedQuantity = listingTotals._sum.quantity ?? 0;
    const completed = orders.filter((order) => order.status === "COMPLETED");
    const completedValue = completed.reduce((sum, order) => sum + order.totalAmount, 0);

    return ok({
      stats: {
        users: usersByRole.reduce((sum, row) => sum + row._count._all, 0),
        farmers: usersByRole.find((row) => row.role === "FARMER")?._count._all ?? 0,
        buyers: usersByRole.find((row) => row.role === "BUYER")?._count._all ?? 0,
        transport: transportCount,
        storage: storageCount,
        listings: listingTotals._count._all,
        totalListedQuantity,
        orders: orders.length,
        completedOrders: completed.length,
        completedValue,
        activeListings: recentListings.filter((listing) => listing.status === "ACTIVE").length
      },
      usersByRole: usersByRole.map((row) => ({ role: row.role, count: row._count._all })),
      listingsByCategory,
      ordersByStatus: ordersByStatus.map((row) => ({ status: row.status, count: row._count._all })),
      monthly: [...monthly.values()],
      recentUsers,
      recentListings,
      recentOrders,
      categories
    });
  } catch (error) {
    return handleApiError(error);
  }
}
