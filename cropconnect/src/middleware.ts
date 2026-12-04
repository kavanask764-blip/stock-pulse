import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "cc_session";

const ROLE_HOME: Record<string, string> = {
  FARMER: "/dashboard/farmer",
  BUYER: "/dashboard/buyer",
  TRANSPORT: "/dashboard/transport",
  STORAGE: "/dashboard/storage",
  ADMIN: "/dashboard/admin"
};

const DASHBOARD_ROLE: Record<string, string> = {
  farmer: "FARMER",
  buyer: "BUYER",
  transport: "TRANSPORT",
  storage: "STORAGE",
  admin: "ADMIN"
};

async function readSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const secretValue = process.env.AUTH_SECRET;
  if (!token || !secretValue || secretValue.length < 24) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secretValue), {
      issuer: "cropconnect"
    });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return { userId: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await readSession(request);

  if ((pathname === "/login" || pathname === "/register") && session) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role] ?? "/", request.url));
  }

  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
    const segment = pathname.split("/")[2] ?? "";
    const required = DASHBOARD_ROLE[segment];
    if (required && session.role !== required) {
      return NextResponse.redirect(new URL(ROLE_HOME[session.role] ?? "/", request.url));
    }
  }

  if (pathname.startsWith("/orders/") && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/orders/:path*", "/login", "/register"]
};
