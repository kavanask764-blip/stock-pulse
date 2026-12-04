import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginClient } from "./LoginClient";
import { PageLoader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to CropConnect to manage listings, offers, orders, transport and storage."
};

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(ROLE_HOME[session.role] ?? "/");

  return (
    <Suspense fallback={<PageLoader label="Loading sign in…" />}>
      <LoginClient />
    </Suspense>
  );
}
