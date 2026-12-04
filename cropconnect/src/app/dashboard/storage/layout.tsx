import type { ReactNode } from "react";
import { requireDashboardRole } from "@/lib/page-auth";

export default async function StorageDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardRole("STORAGE", "/dashboard/storage");
  return children;
}
