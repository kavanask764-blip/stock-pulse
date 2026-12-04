import type { ReactNode } from "react";
import { requireDashboardRole } from "@/lib/page-auth";

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardRole("ADMIN", "/dashboard/admin");
  return children;
}
