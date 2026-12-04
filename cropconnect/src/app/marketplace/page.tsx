import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketplaceClient } from "./MarketplaceClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Marketplace",
  description:
    "Browse fresh crop listings from verified Indian farmers. Filter by crop, category, district, grade and price."
};

export default function MarketplacePage() {
  return (
    <Suspense fallback={<PageLoader label="Loading marketplace…" />}>
      <MarketplaceClient />
    </Suspense>
  );
}
