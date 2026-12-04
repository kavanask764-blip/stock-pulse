import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginClient } from "./LoginClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to CropConnect to manage listings, offers, orders, transport and storage."
};

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading sign in…" />}>
      <LoginClient />
    </Suspense>
  );
}
