import { z } from "zod";

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+91/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number");

const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" ? undefined : v));

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
  role: z.enum(["FARMER", "BUYER", "TRANSPORT", "STORAGE"]),
  avatarUrl: optionalText(500),

  // Farmer
  village: optionalText(100),
  district: optionalText(100),
  state: optionalText(100),
  farmLocation: optionalText(200),
  farmLat: z.coerce.number().min(-90).max(90).optional(),
  farmLng: z.coerce.number().min(-180).max(180).optional(),
  bio: optionalText(600),

  // Buyer
  businessName: optionalText(150),
  businessType: optionalText(80),
  deliveryLocation: optionalText(200),

  // Transport
  vehicleType: optionalText(80),
  capacity: optionalText(80),
  serviceArea: optionalText(200),
  charges: z.coerce.number().min(0).max(10000).optional(),
  vehiclePhoto: optionalText(500),
  description: optionalText(600),

  // Storage
  facilityName: optionalText(150),
  ownerName: optionalText(120),
  contactNumber: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.replace(/[\s-]/g, "").replace(/^\+91/, "") : undefined)),
  location: optionalText(200),
  capacityTonnes: z.coerce.number().min(0).max(1000000).optional(),
  availableTonnes: z.coerce.number().min(0).max(1000000).optional(),
  cropTypes: optionalText(300),
  temperatureRange: optionalText(80),
  facilityPhoto: optionalText(500)
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required")
});

export const cropSchema = z.object({
  cropName: z.string().trim().min(2).max(80),
  categoryId: z.string().trim().min(1, "Choose a category"),
  imageUrl: optionalText(500),
  description: optionalText(1200),
  quantity: z.coerce.number().positive("Quantity must be greater than zero").max(10000000),
  unit: z.enum(["kg", "quintal", "tonne"]),
  expectedPrice: z.coerce.number().positive("Price must be greater than zero").max(1000000),
  quality: z.enum(["A", "B", "C"]),
  harvestDate: z.coerce.date(),
  village: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  pickupLocation: z.string().trim().min(3).max(200),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
  status: z.enum(["ACTIVE", "SOLD", "PAUSED"]).optional()
});

export const offerSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().positive().max(10000000),
  offeredPrice: z.coerce.number().positive().max(1000000),
  deliveryLocation: z.string().trim().min(3).max(200),
  preferredDate: z.coerce.date().optional(),
  message: optionalText(800),
  contactPreference: z.enum(["CHAT", "PHONE"]).optional()
});

export const counterSchema = z.object({
  price: z.coerce.number().positive().max(1000000),
  quantity: z.coerce.number().positive().max(10000000),
  message: optionalText(800)
});

export const messageSchema = z.object({
  orderId: z.string().min(1),
  body: z.string().trim().min(1, "Message cannot be empty").max(2000)
});

export const locationSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  accuracy: z.coerce.number().min(0).max(100000).optional(),
  label: optionalText(200),
  consent: z.literal(true, { errorMap: () => ({ message: "Location sharing requires explicit consent." }) })
});

export const stopLocationSchema = z.object({ reason: optionalText(200) }).optional();

export const transportBookingSchema = z.object({
  providerId: z.string().min(1),
  pickup: z.string().trim().min(3).max(200),
  dropoff: z.string().trim().min(3).max(200),
  scheduledAt: z.coerce.date(),
  quantity: z.string().trim().min(1).max(100),
  notes: optionalText(500),
  orderId: z.string().optional()
});

export const storageBookingSchema = z.object({
  storageId: z.string().min(1),
  cropName: z.string().trim().min(2).max(80),
  quantityTonnes: z.coerce.number().positive().max(100000),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  notes: optionalText(500),
  orderId: z.string().optional()
});

export const bookingStatusSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "IN_TRANSIT", "DELIVERED", "ACTIVE", "COMPLETED", "CANCELLED"])
});

export const orderStatusSchema = z.object({
  status: z.enum([
    "CONTACT_ENABLED",
    "TRANSPORT_ARRANGED",
    "DISPATCHED",
    "DELIVERED",
    "COMPLETED"
  ])
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
  avatarUrl: optionalText(500),
  village: optionalText(100),
  district: optionalText(100),
  state: optionalText(100),
  farmLocation: optionalText(200),
  businessName: optionalText(150),
  businessType: optionalText(80),
  deliveryLocation: optionalText(200),
  vehicleType: optionalText(80),
  capacity: optionalText(80),
  serviceArea: optionalText(200),
  charges: z.coerce.number().min(0).max(10000).optional(),
  facilityName: optionalText(150),
  ownerName: optionalText(120),
  location: optionalText(200),
  capacityTonnes: z.coerce.number().min(0).max(1000000).optional(),
  availableTonnes: z.coerce.number().min(0).max(1000000).optional(),
  cropTypes: optionalText(300),
  temperatureRange: optionalText(80),
  bio: optionalText(600)
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type CropInput = z.infer<typeof cropSchema>;
