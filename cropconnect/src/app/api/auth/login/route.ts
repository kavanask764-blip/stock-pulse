import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { ApiError, getClientIp, handleApiError, ok, parseBody } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { setSessionCookie } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = rateLimit(`login:${ip}`, 30, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError("Too many sign-in attempts. Please wait and try again.", 429);
    }

    const input = await parseBody(request, loginSchema);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new ApiError("Incorrect email or password.", 401);
    }

    await setSessionCookie({
      sub: user.id,
      role: user.role as Role,
      email: user.email,
      name: user.name
    });

    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl
      },
      redirectTo: ROLE_HOME[user.role as Role] ?? "/"
    });
  } catch (error) {
    return handleApiError(error);
  }
}
