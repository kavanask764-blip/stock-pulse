import { NextResponse } from "next/server";
import type { ZodSchema } from "zod";
import { getCurrentUser } from "./auth";
import type { Role } from "./constants";

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ success: false, error: message, details }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) return fail(error.message, error.status, error.details);
  console.error("[API_ERROR]", error);
  const message =
    process.env.NODE_ENV === "development" && error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";
  return fail(message, 500);
}

export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) throw new ApiError("Please sign in to continue.", 401);
  if (roles && roles.length > 0 && !roles.includes(user.role as Role)) {
    throw new ApiError("You do not have permission to perform this action.", 403);
  }
  return user;
}

export async function parseBody<T>(request: Request, schema: ZodSchema<T>): Promise<T> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw new ApiError("Invalid JSON body.", 400);
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new ApiError(first ? `${first.path.join(".")}: ${first.message}` : "Invalid input.", 422, result.error.flatten());
  }
  return result.data;
}

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}
