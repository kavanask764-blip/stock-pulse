import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterClient } from "./RegisterClient";
import { PageLoader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join CropConnect as a farmer, buyer, transport provider or cold storage facility."
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading registration…" />}>
      <RegisterClient />
    </Suspense>
  );
}
