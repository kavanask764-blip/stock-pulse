import { handleApiError, ok } from "@/lib/api";
import { clearSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    clearSessionCookie();
    return ok({ message: "Signed out" });
  } catch (error) {
    return handleApiError(error);
  }
}
