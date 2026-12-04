import type { ReactNode } from "react";
import { requireDashboardRole } from "@/lib/page-auth";

export default async function BuyerDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardRole("BUYER", "/dashboard/buyer");
  return children;
}
