import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerDashboardClient } from "./BuyerDashboardClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Buyer dashboard",
  description: "Track your offers, accepted orders and sourcing activity on CropConnect."
};

export default function BuyerDashboardPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening your buyer dashboard…" />}>
      <BuyerDashboardClient />
    </Suspense>
  );
}
