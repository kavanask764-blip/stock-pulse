import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { ApiError, getClientIp, handleApiError, ok, parseBody } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { setSessionCookie } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";

export const dynamic = "force-dynamic";

function requireField(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError(`${label} is required for this account type.`, 422);
  }
  return value.trim();
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const limit = rateLimit(`register:${ip}`, 8, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError("Too many registration attempts. Please try again later.", 429);
    }

    const input = await parseBody(request, registerSchema);

    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ApiError("An account with this email already exists.", 409);

    const passwordHash = await bcrypt.hash(input.password, 12);

    const profileData: Record<string, unknown> = {};
    if (input.role === "FARMER") {
      requireField(input.village, "Village");
      requireField(input.district, "District");
      requireField(input.state, "State");
      requireField(input.farmLocation, "Farm location");
      profileData.farmerProfile = {
        create: {
          village: input.village!,
          district: input.district!,
          state: input.state!,
          farmLocation: input.farmLocation!,
          farmLat: input.farmLat,
          farmLng: input.farmLng,
          bio: input.bio,
          profilePhoto: input.avatarUrl
        }
      };
    }
    if (input.role === "BUYER") {
      requireField(input.businessName, "Business name");
      requireField(input.businessType, "Business type");
      requireField(input.deliveryLocation, "Delivery location");
      profileData.buyerProfile = {
        create: {
          businessName: input.businessName!,
          businessType: input.businessType!,
          deliveryLocation: input.deliveryLocation!
        }
      };
    }
    if (input.role === "TRANSPORT") {
      requireField(input.vehicleType, "Vehicle type");
      requireField(input.capacity, "Vehicle capacity");
      requireField(input.serviceArea, "Service area");
      if (input.charges === undefined) throw new ApiError("Transportation charges are required.", 422);
      profileData.transportProfile = {
        create: {
          vehicleType: input.vehicleType!,
          capacity: input.capacity!,
          serviceArea: input.serviceArea!,
          charges: input.charges,
          vehiclePhoto: input.vehiclePhoto,
          description: input.description
        }
      };
    }
    if (input.role === "STORAGE") {
      requireField(input.facilityName, "Facility name");
      requireField(input.ownerName, "Owner name");
      requireField(input.contactNumber, "Contact number");
      if (!/^[6-9]\d{9}$/.test(input.contactNumber!)) {
        throw new ApiError("Enter a valid 10-digit storage contact number.", 422);
      }
      requireField(input.location, "Location");
      requireField(input.cropTypes, "Suitable crop types");
      requireField(input.temperatureRange, "Temperature range");
      if (input.capacityTonnes === undefined) throw new ApiError("Storage capacity is required.", 422);
      if (input.charges === undefined) throw new ApiError("Storage charges are required.", 422);
      profileData.storageProfile = {
        create: {
          facilityName: input.facilityName!,
          ownerName: input.ownerName!,
          contactNumber: input.contactNumber!,
          location: input.location!,
          district: input.district || input.location!,
          state: input.state || "Karnataka",
          capacityTonnes: input.capacityTonnes,
          availableTonnes: input.availableTonnes ?? input.capacityTonnes,
          cropTypes: input.cropTypes!,
          temperatureRange: input.temperatureRange!,
          charges: input.charges,
          facilityPhoto: input.facilityPhoto,
          lat: input.farmLat,
          lng: input.farmLng
        }
      };
    }

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: input.role,
        avatarUrl: input.avatarUrl,
        ...profileData
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        avatarUrl: true,
        createdAt: true
      }
    });

    await setSessionCookie({
      sub: user.id,
      role: user.role as Role,
      email: user.email,
      name: user.name
    });

    return ok(
      {
        user,
        redirectTo: ROLE_HOME[user.role as Role] ?? "/"
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
