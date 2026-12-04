import type { ReactNode } from "react";
import { requireDashboardRole } from "@/lib/page-auth";

export default async function TransportDashboardLayout({ children }: { children: ReactNode }) {
  await requireDashboardRole("TRANSPORT", "/dashboard/transport");
  return children;
}
