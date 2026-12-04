"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  BarChart3,
  Boxes,
  CircleDollarSign,
  Database,
  LayoutDashboard,
  Package,
  Plus,
  Sprout,
  Tags,
  Truck,
  UserRound,
  Users,
  Warehouse
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge, Button, EmptyState, Field, Input, Modal, PageLoader, StatCard, StatusBadge, Textarea } from "@/components/ui";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatCompactINR, formatDate, formatINR, formatNumber, slugify } from "@/lib/utils";
import { ROLE_LABELS, type Role } from "@/lib/constants";

type AdminData = {
  stats: {
    users: number;
    farmers: number;
    buyers: number;
    transport: number;
    storage: number;
    listings: number;
    totalListedQuantity: number;
    orders: number;
    completedOrders: number;
    completedValue: number;
    activeListings: number;
  };
  usersByRole: Array<{ role: string; count: number }>;
  listingsByCategory: Array<{ category: string; count: number; quantity: number }>;
  ordersByStatus: Array<{ status: string; count: number }>;
  monthly: Array<{ month: string; orders: number; value: number }>;
  recentUsers: Array<{ id: string; name: string; email: string; role: string; createdAt: string }>;
  recentListings: Array<{
    id: string;
    cropName: string;
    quantity: number;
    unit: string;
    expectedPrice: number;
    status: string;
    createdAt: string;
    district: string;
    farmer: { name: string };
    category: { name: string };
  }>;
  recentOrders: Array<{
    id: string;
    reference: string;
    quantity: number;
    agreedPrice: number;
    totalAmount: number;
    status: string;
    createdAt: string;
    listing: { cropName: string };
    farmer: { name: string };
    buyer: { name: string };
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    _count: { listings: number };
  }>;
};

const TABS = [
  { value: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { value: "users", label: "Users", icon: <Users className="h-4 w-4" /> },
  { value: "listings", label: "Listings", icon: <Sprout className="h-4 w-4" /> },
  { value: "orders", label: "Orders", icon: <Package className="h-4 w-4" /> },
  { value: "categories", label: "Categories", icon: <Tags className="h-4 w-4" /> }
];

const VALID_TABS = TABS.map((tab) => tab.value);

export function AdminDashboardClient() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { success, error } = useToast();
  const initialTab = searchParams.get("tab") ?? "overview";
  const [tab, setTab] = useState(VALID_TABS.includes(initialTab) ? initialTab : "overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [categoryImage, setCategoryImage] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const result = await apiFetch<AdminData>("/api/admin/stats");
      setData(result);
    } catch (err) {
      setLoadError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
  }, [user, load]);

  const changeTab = (value: string) => {
    setTab(value);
    const url = value === "overview" ? "/dashboard/admin" : `/dashboard/admin?tab=${value}`;
    window.history.replaceState(null, "", url);
  };

  const createCategory = async () => {
    if (!categoryName.trim() || !categorySlug.trim()) {
      error("Add a category name and slug.");
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: categoryName.trim(),
          slug: categorySlug.trim(),
          description: categoryDescription.trim() || undefined,
          imageUrl: categoryImage.trim() || undefined
        })
      });
      success("Category created.");
      setCategoryOpen(false);
      setCategoryName("");
      setCategorySlug("");
      setCategoryDescription("");
      setCategoryImage("");
      await load();
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setCreating(false);
    }
  };

  const ordersByStatus = useMemo(() => data?.ordersByStatus ?? [], [data]);

  if (authLoading || (loading && !loadError)) return <PageLoader label="Opening the admin console…" />;

  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Sign in to view the admin console"
          description="Administrator access is limited to the seeded admin account."
          action={<Button href="/login?next=/dashboard/admin">Sign in</Button>}
        />
      </div>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="container-page py-20">
        <EmptyState
          title="Administrator access required"
          description="This console is only available to admin accounts. Open your own dashboard from the account menu."
          action={<Button href="/dashboard">Go to my dashboard</Button>}
        />
      </div>
    );
  }

  return (
    <>
      <DashboardShell
        eyebrow="Administration"
        title="Platform overview"
        description="Aggregate statistics, recent activity and market categories. Admin access is read-only outside category management."
        tabs={TABS.map((item) => ({
          ...item,
          count: item.value === "users" ? data?.stats.users : item.value === "listings" ? data?.stats.listings : item.value === "orders" ? data?.stats.orders : item.value === "categories" ? data?.categories.length : undefined
        }))}
        tab={tab}
        onTab={changeTab}
        actions={
          <Button variant="harvest" size="sm" onClick={() => setCategoryOpen(true)}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        }
      >
        {loadError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <span>{loadError}</span>
            <Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>
          </div>
        )}

        {data && tab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total users" value={formatNumber(data.stats.users)} hint={`${data.stats.farmers} farmers · ${data.stats.buyers} buyers`} icon={<Users className="h-4 w-4" />} tone="white" />
              <StatCard label="Crop listings" value={formatNumber(data.stats.listings)} hint={`${data.stats.activeListings} active`} icon={<Sprout className="h-4 w-4" />} />
              <StatCard label="Orders" value={formatNumber(data.stats.orders)} hint={`${data.stats.completedOrders} completed`} icon={<Package className="h-4 w-4" />} tone="white" />
              <StatCard label="Completed value" value={formatCompactINR(data.stats.completedValue)} hint="Sum of completed demo orders" icon={<CircleDollarSign className="h-4 w-4" />} tone="harvest" />
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                      <BarChart3 className="h-4 w-4 text-leaf" /> Orders per month
                    </h2>
                    <p className="text-[10px] text-ink/40">Last six months · demo order records</p>
                  </div>
                  <Badge tone="mist">Orders</Badge>
                </div>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,77,43,0.08)" vertical={false} />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                      <Tooltip
                        formatter={(value: number, name: string) =>
                          name === "orders" ? [formatNumber(value), "Orders"] : [formatINR(value), "Value"]
                        }
                      />
                      <Bar dataKey="orders" fill="#238B45" radius={[6, 6, 0, 0]} maxBarSize={46} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <h2 className="font-display text-base font-semibold text-forest">Users by role</h2>
                <div className="mt-3 space-y-2.5">
                  {data.usersByRole.map((row) => {
                    const pct = data.stats.users ? Math.round((row.count / data.stats.users) * 100) : 0;
                    return (
                      <div key={row.role}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-forest">{ROLE_LABELS[row.role as Role] ?? row.role}</span>
                          <span className="text-ink/45">{row.count} · {pct}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist">
                          <div className="h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-forest/10 pt-3">
                  <div className="rounded-xl bg-canvas px-3 py-2">
                    <p className="flex items-center gap-1 text-[9px] uppercase tracking-wide text-ink/40"><Truck className="h-3 w-3" /> Transport</p>
                    <p className="text-sm font-bold text-forest">{data.stats.transport}</p>
                  </div>
                  <div className="rounded-xl bg-canvas px-3 py-2">
                    <p className="flex items-center gap-1 text-[9px] uppercase tracking-wide text-ink/40"><Warehouse className="h-3 w-3" /> Storage</p>
                    <p className="text-sm font-bold text-forest">{data.stats.storage}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                  <Boxes className="h-4 w-4 text-leaf" /> Listings by category
                </h2>
                <div className="mt-3 space-y-2">
                  {data.listingsByCategory.map((row) => (
                    <div key={row.category} className="flex items-center justify-between rounded-xl bg-canvas/60 px-3 py-2">
                      <span className="text-xs font-medium text-forest">{row.category}</span>
                      <span className="text-[11px] text-ink/50">
                        {row.count} listing{row.count === 1 ? "" : "s"} · {formatNumber(row.quantity)} units
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card sm:p-5">
                <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-forest">
                  <Package className="h-4 w-4 text-leaf" /> Orders by status
                </h2>
                <div className="mt-3 space-y-2">
                  {ordersByStatus.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-forest/15 bg-canvas/50 px-3 py-6 text-center text-[11px] text-ink/45">
                      No orders in the database yet.
                    </p>
                  ) : (
                    ordersByStatus.map((row) => (
                      <div key={row.status} className="flex items-center justify-between rounded-xl bg-canvas/60 px-3 py-2">
                        <StatusBadge status={row.status} />
                        <span className="text-xs font-semibold text-forest">{row.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-harvest/40 bg-harvest/10 p-4">
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink/60">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6b5000]" />
                <span>
                  <strong className="text-[#6b5000]">Demo dataset:</strong> all users, listings, orders and prices are
                  seeded demonstration records. Market prices are sample data unless a data.gov.in API key is configured.
                  No real payments are processed.
                </span>
              </p>
            </div>
          </div>
        )}

        {data && tab === "users" && (
          <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
              <div>
                <h2 className="font-display text-base font-semibold text-forest">Recent registrations</h2>
                <p className="text-[10px] text-ink/40">Eight most recent accounts</p>
              </div>
              <Badge tone="mist">{formatNumber(data.stats.users)} total</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-canvas/80 text-[10px] uppercase tracking-wide text-ink/45">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Name</th>
                    <th className="px-4 py-2.5 font-semibold">Email</th>
                    <th className="px-4 py-2.5 font-semibold">Role</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentUsers.map((row) => (
                    <tr key={row.id} className="border-t border-forest/5">
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2 font-semibold text-forest">
                          <UserRound className="h-3.5 w-3.5 text-leaf" /> {row.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-ink/60">{row.email}</td>
                      <td className="px-4 py-2.5">
                        <Badge tone="mist">{ROLE_LABELS[row.role as Role] ?? row.role}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right text-[10px] text-ink/45">{formatDate(row.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && tab === "listings" && (
          <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-forest">Recent listings</h2>
              <Badge tone="mist">{formatNumber(data.stats.listings)} total</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-canvas/80 text-[10px] uppercase tracking-wide text-ink/45">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Crop</th>
                    <th className="px-4 py-2.5 font-semibold">Farmer</th>
                    <th className="px-4 py-2.5 font-semibold">Category</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Qty</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Ask /kg</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentListings.map((row) => (
                    <tr key={row.id} className="border-t border-forest/5">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-forest">{row.cropName}</p>
                        <p className="text-[10px] text-ink/40">{row.district}</p>
                      </td>
                      <td className="px-4 py-2.5 text-ink/60">{row.farmer.name}</td>
                      <td className="px-4 py-2.5 text-ink/60">{row.category.name}</td>
                      <td className="px-4 py-2.5 text-right text-ink/60">{formatNumber(row.quantity)} {row.unit}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-forest">{formatINR(row.expectedPrice)}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={row.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && tab === "orders" && (
          <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-forest">Recent orders</h2>
              <Badge tone="mist">{formatNumber(data.stats.orders)} total</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-canvas/80 text-[10px] uppercase tracking-wide text-ink/45">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Reference</th>
                    <th className="px-4 py-2.5 font-semibold">Crop</th>
                    <th className="px-4 py-2.5 font-semibold">Farmer → Buyer</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Value</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((row) => (
                    <tr key={row.id} className="border-t border-forest/5">
                      <td className="px-4 py-2.5 font-mono text-[10px] text-ink/60">{row.reference}</td>
                      <td className="px-4 py-2.5 font-semibold text-forest">{row.listing.cropName}</td>
                      <td className="px-4 py-2.5 text-ink/60">{row.farmer.name} → {row.buyer.name}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-forest">{formatINR(row.totalAmount)}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={row.status} /></td>
                    </tr>
                  ))}
                  {data.recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-xs text-ink/45">
                        No orders yet. Accept a demo offer to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && tab === "categories" && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink/55">Categories group listings across the marketplace. New categories appear immediately.</p>
              <Button size="sm" onClick={() => setCategoryOpen(true)}>
                <Plus className="h-4 w-4" /> Add category
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.categories.map((category) => (
                <div key={category.id} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-forest">{category.name}</h3>
                      <p className="font-mono text-[10px] text-ink/40">/{category.slug}</p>
                    </div>
                    <Badge tone="mist">{category._count.listings} listings</Badge>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-ink/55">
                    {category.description || "No description provided for this category."}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </DashboardShell>

      <Modal
        open={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title="Add a crop category"
        description="Use a short name and a URL-safe slug. Categories cannot be deleted from this console."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCategoryOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={createCategory} loading={creating} disabled={!categoryName || !categorySlug}>
              Create category
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Field label="Name" htmlFor="category-name" required>
            <Input
              id="category-name"
              value={categoryName}
              onChange={(event) => {
                setCategoryName(event.target.value);
                setCategorySlug(slugify(event.target.value));
              }}
              maxLength={60}
              placeholder="e.g. Flowers"
            />
          </Field>
          <Field label="Slug" htmlFor="category-slug" required hint="Lowercase letters, numbers and hyphens only.">
            <Input
              id="category-slug"
              value={categorySlug}
              onChange={(event) => setCategorySlug(slugify(event.target.value))}
              maxLength={60}
              placeholder="flowers"
            />
          </Field>
          <Field label="Description" htmlFor="category-description">
            <Textarea
              id="category-description"
              rows={2}
              value={categoryDescription}
              onChange={(event) => setCategoryDescription(event.target.value)}
              maxLength={300}
            />
          </Field>
          <Field label="Image URL (optional)" htmlFor="category-image" hint="Use an existing /assets/... path or an uploaded image URL.">
            <Input
              id="category-image"
              value={categoryImage}
              onChange={(event) => setCategoryImage(event.target.value)}
              maxLength={500}
              placeholder="/assets/crops/mango.jpg"
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
