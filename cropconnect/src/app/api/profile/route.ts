import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { profileSchema } from "@/lib/validators";
import { ApiError, handleApiError, ok, parseBody, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const full = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true, name: true, email: true, phone: true, role: true, avatarUrl: true, createdAt: true,
        farmerProfile: true,
        buyerProfile: true,
        transportProfile: true,
        storageProfile: true
      }
    });
    return ok(full);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, profileSchema);
    if (user.role === "ADMIN") {
      throw new ApiError("Admin profile is managed by the platform.", 403);
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { name: input.name, phone: input.phone, avatarUrl: input.avatarUrl }
      });

      if (user.role === "FARMER" && user.farmerProfile) {
        await tx.farmerProfile.update({
          where: { userId: user.id },
          data: {
            village: input.village ?? user.farmerProfile.village,
            district: input.district ?? user.farmerProfile.district,
            state: input.state ?? user.farmerProfile.state,
            farmLocation: input.farmLocation ?? user.farmerProfile.farmLocation,
            bio: input.bio
          }
        });
      }
      if (user.role === "BUYER" && user.buyerProfile) {
        await tx.buyerProfile.update({
          where: { userId: user.id },
          data: {
            businessName: input.businessName ?? user.buyerProfile.businessName,
            businessType: input.businessType ?? user.buyerProfile.businessType,
            deliveryLocation: input.deliveryLocation ?? user.buyerProfile.deliveryLocation
          }
        });
      }
      if (user.role === "TRANSPORT" && user.transportProfile) {
        await tx.transportProvider.update({
          where: { userId: user.id },
          data: {
            vehicleType: input.vehicleType ?? user.transportProfile.vehicleType,
            capacity: input.capacity ?? user.transportProfile.capacity,
            serviceArea: input.serviceArea ?? user.transportProfile.serviceArea,
            charges: input.charges ?? user.transportProfile.charges
          }
        });
      }
      if (user.role === "STORAGE" && user.storageProfile) {
        await tx.storageProvider.update({
          where: { userId: user.id },
          data: {
            facilityName: input.facilityName ?? user.storageProfile.facilityName,
            ownerName: input.ownerName ?? user.storageProfile.ownerName,
            location: input.location ?? user.storageProfile.location,
            capacityTonnes: input.capacityTonnes ?? user.storageProfile.capacityTonnes,
            availableTonnes: input.availableTonnes ?? user.storageProfile.availableTonnes,
            cropTypes: input.cropTypes ?? user.storageProfile.cropTypes,
            temperatureRange: input.temperatureRange ?? user.storageProfile.temperatureRange
          }
        });
      }
    });

    return ok({ message: "Profile updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
