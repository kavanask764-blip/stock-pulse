import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboardClient } from "./AdminDashboardClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Admin console",
  description: "Platform-wide statistics, recent activity and crop category management."
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PageLoader label="Opening the admin console…" />}>
      <AdminDashboardClient />
    </Suspense>
  );
}
