import type { Metadata } from "next";
import { Suspense } from "react";
import { TransportDashboardClient } from "./TransportDashboardClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Transport dashboard",
  description: "Manage crop transport requests, accept pickups and update delivery status."
};

export default function TransportDashboardPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening your transport dashboard…" />}>
      <TransportDashboardClient />
    </Suspense>
  );
}
