import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  redirect(ROLE_HOME[user.role as Role] ?? "/");
}
