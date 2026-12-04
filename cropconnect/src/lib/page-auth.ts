import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";

export async function requireDashboardRole(role: Role, pathname: string): Promise<void> {
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(pathname)}`);
  }
  if (session.role !== role) {
    redirect(ROLE_HOME[session.role] ?? "/");
  }
}
