import type { Metadata } from "next";
import { Suspense } from "react";
import { FarmerDashboardClient } from "./FarmerDashboardClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Farmer dashboard",
  description: "Manage crop listings, buyer offers, orders, transport requests and storage bookings."
};

export default function FarmerDashboardPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening your farm dashboard…" />}>
      <FarmerDashboardClient />
    </Suspense>
  );
}
