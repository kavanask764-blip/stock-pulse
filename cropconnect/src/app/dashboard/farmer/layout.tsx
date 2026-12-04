import type { ReactNode } from "react";
import { requireDashboardRole } from "@/lib/page-auth";

export default async function FarmerDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardRole("FARMER", "/dashboard/farmer");
  return children;
}
