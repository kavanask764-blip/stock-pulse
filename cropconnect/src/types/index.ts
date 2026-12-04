export type Role = "FARMER" | "BUYER" | "TRANSPORT" | "STORAGE" | "ADMIN";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl: string | null;
  createdAt: string;
  farmerProfile?: {
    village: string;
    district: string;
    state: string;
    farmLocation: string;
    farmLat: number | null;
    farmLng: number | null;
    bio: string | null;
  } | null;
  buyerProfile?: {
    businessName: string;
    businessType: string;
    deliveryLocation: string;
  } | null;
  transportProfile?: {
    vehicleType: string;
    capacity: string;
    serviceArea: string;
    charges: number;
    available: boolean;
  } | null;
  storageProfile?: {
    facilityName: string;
    location: string;
    capacityTonnes: number;
    availableTonnes: number;
    charges: number;
  } | null;
};

export type FarmerPublic = {
  id: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
  avgRating?: number | null;
  reviewCount?: number;
  farmerProfile?: {
    village: string;
    district: string;
    state: string;
    bio: string | null;
    profilePhoto?: string | null;
  } | null;
};

export type CropListing = {
  id: string;
  farmerId: string;
  categoryId: string;
  cropName: string;
  imageUrl: string | null;
  description: string | null;
  quantity: number;
  unit: "kg" | "quintal" | "tonne" | string;
  expectedPrice: number;
  quality: string;
  harvestDate: string;
  village: string;
  district: string;
  state: string;
  pickupLocation: string;
  status: string;
  createdAt: string;
  distanceKm?: number | null;
  category?: { id: string; name: string; slug?: string };
  farmer?: FarmerPublic;
  _count?: { offers: number };
  canEdit?: boolean;
  isBuyer?: boolean;
  isSignedIn?: boolean;
};

export type CounterOffer = {
  id: string;
  offerId: string;
  actorId: string;
  actorRole: "BUYER" | "FARMER";
  price: number;
  quantity: number;
  message: string | null;
  createdAt: string;
  actor?: { id: string; name: string; role?: string };
};

export type Offer = {
  id: string;
  listingId: string;
  buyerId: string;
  farmerId: string;
  quantity: number;
  offeredPrice: number;
  deliveryLocation: string;
  preferredDate: string | null;
  message: string | null;
  contactPreference: string | null;
  status: "PENDING" | "COUNTERED" | "ACCEPTED" | "REJECTED" | "CANCELLED";
  latestActor: "BUYER" | "FARMER";
  createdAt: string;
  updatedAt: string;
  listing?: {
    id: string;
    cropName: string;
    imageUrl: string | null;
    unit: string;
    quantity: number;
    district?: string;
  };
  buyer?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    buyerProfile?: { businessName: string; businessType: string; deliveryLocation: string } | null;
  };
  farmer?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    farmerProfile?: { village: string; district: string; state: string } | null;
  };
  counters: CounterOffer[];
  order?: { id: string; reference: string; status: string } | null;
};

export type Order = {
  id: string;
  reference: string;
  offerId: string;
  listingId: string;
  farmerId: string;
  buyerId: string;
  quantity: number;
  agreedPrice: number;
  totalAmount: number;
  deliveryLocation: string;
  status: string;
  contactRevealedAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  role?: "FARMER" | "BUYER";
  canAdvanceTo?: string | null;
  listing: CropListing & { category?: { name: string } };
  farmer: {
    id: string;
    name: string;
    phone: string;
    avatarUrl: string | null;
    farmerProfile?: { village: string; district: string; state: string } | null;
  };
  buyer: {
    id: string;
    name: string;
    phone: string;
    avatarUrl: string | null;
    buyerProfile?: { businessName: string; businessType: string; deliveryLocation: string } | null;
  };
  offer?: Offer;
  location: FarmerLocation | null;
  transport?: Array<{
    id: string;
    status: string;
    scheduledAt: string;
    provider: { vehicleType: string; user: { name: string } };
  }>;
  reviews?: Array<{ id: string; rating: number; comment: string | null }>;
};

export type FarmerLocation = {
  id: string;
  orderId: string;
  farmerId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  label: string | null;
  active: boolean;
  consentAt: string;
  lastUpdatedAt: string;
  expiresAt: string;
};

export type Message = {
  id: string;
  orderId: string;
  senderId: string;
  body: string;
  type: "TEXT" | "OFFER" | "SYSTEM";
  createdAt: string;
  readAt: string | null;
  sender: { id: string; name: string; role: string; avatarUrl: string | null };
};

export type Notification = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type MarketPriceRow = {
  id: string;
  cropName: string;
  category: string;
  marketName: string;
  district: string;
  state: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  date: string;
  source: string;
  isSample: boolean;
};

export type TransportProvider = {
  id: string;
  userId: string;
  vehicleType: string;
  capacity: string;
  serviceArea: string;
  charges: number;
  vehiclePhoto: string | null;
  available: boolean;
  description: string | null;
  user: { id: string; name: string };
};

export type StorageFacility = {
  id: string;
  userId: string;
  facilityName: string;
  ownerName: string;
  contactNumber: string;
  location: string;
  district: string;
  state: string;
  lat: number | null;
  lng: number | null;
  capacityTonnes: number;
  availableTonnes: number;
  cropTypes: string;
  temperatureRange: string;
  charges: number;
  facilityPhoto: string | null;
  available: boolean;
  user: { id: string; name: string };
};
