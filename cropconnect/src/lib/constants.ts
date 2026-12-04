import type { NextRequest } from "next/server";

export const ROLES = ["FARMER", "BUYER", "TRANSPORT", "STORAGE", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  FARMER: "Farmer",
  BUYER: "Buyer",
  TRANSPORT: "Transport Provider",
  STORAGE: "Cold Storage Provider",
  ADMIN: "Administrator"
};

export const ROLE_HOME: Record<Role, string> = {
  FARMER: "/dashboard/farmer",
  BUYER: "/dashboard/buyer",
  TRANSPORT: "/dashboard/transport",
  STORAGE: "/dashboard/storage",
  ADMIN: "/dashboard/admin"
};

export const ORDER_STATUSES = [
  "ACCEPTED",
  "CONTACT_ENABLED",
  "TRANSPORT_ARRANGED",
  "DISPATCHED",
  "DELIVERED",
  "COMPLETED"
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  ACCEPTED: "Accepted",
  CONTACT_ENABLED: "Contact Enabled",
  TRANSPORT_ARRANGED: "Transport Arranged",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  COMPLETED: "Completed"
};

export const OFFER_STATUSES = ["PENDING", "COUNTERED", "ACCEPTED", "REJECTED", "CANCELLED"] as const;

export const QUALITY_GRADES = ["A", "B", "C"] as const;

export const UNITS = ["kg", "quintal", "tonne"] as const;

export const UNIT_TO_KG: Record<string, number> = {
  kg: 1,
  quintal: 100,
  tonne: 1000
};

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
] as const;

export const BUSINESS_TYPES = [
  "Retailer",
  "Wholesaler",
  "Restaurant / Hotel",
  "Food Processor",
  "Exporter",
  "Institutional Buyer",
  "Other"
] as const;

export const VEHICLE_TYPES = [
  "Mini Truck (Tata Ace)",
  "Pickup Truck",
  "Medium Truck (14 ft)",
  "Large Truck (22 ft)",
  "Refrigerated Truck",
  "Tractor Trolley"
] as const;

export const SORT_OPTIONS = [
  { value: "recent", label: "Recently listed" },
  { value: "price-asc", label: "Lowest price" },
  { value: "price-desc", label: "Highest price" },
  { value: "nearest", label: "Nearest farmer" }
] as const;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl: string | null;
  createdAt: string;
  farmerProfile?: unknown;
  buyerProfile?: unknown;
  transportProfile?: unknown;
  storageProfile?: unknown;
};
