import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./constants";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "cc_session";
const SESSION_DAYS = 7;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 24) {
    throw new Error("AUTH_SECRET is missing or too short. Set it in .env (min 24 chars).");
  }
  return new TextEncoder().encode(value);
}

export type SessionPayload = {
  sub: string;
  role: Role;
  email: string;
  name: string;
};

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ role: payload.role, email: payload.email, name: payload.name })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .setIssuer("cropconnect")
    .sign(secret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: "cropconnect" });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? "")
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await createSessionToken(payload);
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60
  });
}

export function clearSessionCookie() {
  cookies().set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
  farmerProfile: true,
  buyerProfile: true,
  transportProfile: true,
  storageProfile: true
} as const;

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: publicUserSelect
  });
  return user;
}

export async function getAuthUser() {
  const user = await getCurrentUser();
  return user;
}

/** Remove secrets / private coordinates before returning a user over the API. */
export function sanitiseUser<T extends Record<string, unknown> | null>(user: T) {
  if (!user) return user;
  const copy: Record<string, unknown> = { ...user };
  delete copy.passwordHash;
  return copy;
}

export function ownsOrder(
  order: { farmerId: string; buyerId: string },
  userId: string
) {
  return order.farmerId === userId || order.buyerId === userId;
}
