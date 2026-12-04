import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RegisterClient } from "./RegisterClient";
import { PageLoader } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join CropConnect as a farmer, buyer, transport provider or cold storage facility."
};

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect(ROLE_HOME[session.role] ?? "/");

  return (
    <Suspense fallback={<PageLoader label="Loading registration…" />}>
      <RegisterClient />
    </Suspense>
  );
}
