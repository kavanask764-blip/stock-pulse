import type { Metadata } from "next";
import { Suspense } from "react";
import { StorageDashboardClient } from "./StorageDashboardClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Storage dashboard",
  description: "Manage cold storage and warehouse booking requests from farmers."
};

export default function StorageDashboardPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening your storage dashboard…" />}>
      <StorageDashboardClient />
    </Suspense>
  );
}
