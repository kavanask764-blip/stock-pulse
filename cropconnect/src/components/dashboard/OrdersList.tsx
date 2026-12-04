import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";

export type OrderSummary = {
  id: string;
  reference: string;
  quantity: number;
  agreedPrice: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  listing: { id: string; cropName: string; imageUrl: string | null; unit: string; category?: { name: string } | null };
  farmer: { id: string; name: string; avatarUrl?: string | null };
  buyer: { id: string; name: string; avatarUrl?: string | null; buyerProfile?: { businessName: string } | null };
  location?: { active: boolean; lastUpdatedAt: string; expiresAt: string } | null;
};

export function OrdersList({ orders, role }: { orders: OrderSummary[]; role: "FARMER" | "BUYER" }) {
  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const counterpart = role === "FARMER" ? order.buyer : order.farmer;
        return (
          <Link
            key={order.id}
            href={`/orders/${order.id}`}
            className="group flex flex-col gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-card transition hover:border-leaf/30 hover:shadow-lift sm:flex-row sm:items-center"
          >
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-mist">
              <SmartImage src={order.listing.imageUrl} alt={order.listing.cropName} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-base font-semibold text-forest">{order.listing.cropName}</p>
                <StatusBadge status={order.status} />
                {order.location?.active && <Badge tone="leaf">Live location</Badge>}
              </div>
              <p className="mt-0.5 text-xs text-ink/55">
                {order.reference} · {formatNumber(order.quantity)} {order.listing.unit} · {formatINR(order.agreedPrice)}/kg
              </p>
              <p className="mt-0.5 text-[11px] text-ink/40">
                {role === "FARMER" ? "Buyer" : "Farmer"}:{" "}
                {role === "BUYER" && order.buyer?.buyerProfile?.businessName
                  ? order.buyer.buyerProfile.businessName
                  : counterpart.name}{" "}
                · Order placed {formatDate(order.createdAt)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
              <div className="text-right">
                <p className="font-display text-lg font-bold text-forest">{formatINR(order.totalAmount)}</p>
                <p className="text-[10px] uppercase tracking-wide text-ink/40">Order value</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-leaf">
                Open <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        );
      })}
      {orders.length === 0 && (
        <p className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-forest/20 bg-white/60 px-4 py-10 text-sm text-ink/50">
          <MapPin className="h-4 w-4" /> No orders yet.
        </p>
      )}
    </div>
  );
}
