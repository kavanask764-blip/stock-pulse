"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Loader2, ShieldCheck, UserRound } from "lucide-react";
import { Badge, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError, uploadImage } from "@/lib/client";
import { BUSINESS_TYPES, INDIAN_STATES, VEHICLE_TYPES, ROLE_LABELS, type Role } from "@/lib/constants";
import { DISTRICTS } from "@/lib/indian-markets";

type ProfileData = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl: string | null;
  farmerProfile?: {
    village: string;
    district: string;
    state: string;
    farmLocation: string;
    farmLat: number | null;
    farmLng: number | null;
    bio: string | null;
  } | null;
  buyerProfile?: { businessName: string; businessType: string; deliveryLocation: string } | null;
  transportProfile?: {
    vehicleType: string;
    capacity: string;
    serviceArea: string;
    charges: number;
    available: boolean;
  } | null;
  storageProfile?: {
    facilityName: string;
    ownerName: string;
    location: string;
    district: string;
    state: string;
    capacityTonnes: number;
    availableTonnes: number;
    cropTypes: string;
    temperatureRange: string;
    charges: number;
  } | null;
};

const emptyForm = {
  name: "",
  phone: "",
  avatarUrl: "",
  village: "",
  district: "Mysuru",
  state: "Karnataka",
  farmLocation: "",
  bio: "",
  businessName: "",
  businessType: "Retailer",
  deliveryLocation: "",
  vehicleType: "Mini Truck (Tata Ace)",
  capacity: "",
  serviceArea: "",
  charges: "",
  facilityName: "",
  ownerName: "",
  location: "",
  capacityTonnes: "",
  availableTonnes: "",
  cropTypes: "",
  temperatureRange: ""
};

export function ProfileForm({ onSaved }: { onSaved?: () => void }) {
  const { success, error } = useToast();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<ProfileData>("/api/profile")
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setForm({
          ...emptyForm,
          name: data.name,
          phone: data.phone,
          avatarUrl: data.avatarUrl ?? "",
          village: data.farmerProfile?.village ?? "",
          district: data.farmerProfile?.district ?? data.storageProfile?.district ?? "Mysuru",
          state: data.farmerProfile?.state ?? data.storageProfile?.state ?? "Karnataka",
          farmLocation: data.farmerProfile?.farmLocation ?? "",
          bio: data.farmerProfile?.bio ?? "",
          businessName: data.buyerProfile?.businessName ?? "",
          businessType: data.buyerProfile?.businessType ?? "Retailer",
          deliveryLocation: data.buyerProfile?.deliveryLocation ?? "",
          vehicleType: data.transportProfile?.vehicleType ?? "Mini Truck (Tata Ace)",
          capacity: data.transportProfile?.capacity ?? "",
          serviceArea: data.transportProfile?.serviceArea ?? "",
          charges: data.transportProfile?.charges ? String(data.transportProfile.charges) : "",
          facilityName: data.storageProfile?.facilityName ?? "",
          ownerName: data.storageProfile?.ownerName ?? "",
          location: data.storageProfile?.location ?? "",
          capacityTonnes: data.storageProfile?.capacityTonnes ? String(data.storageProfile.capacityTonnes) : "",
          availableTonnes: data.storageProfile?.availableTonnes ? String(data.storageProfile.availableTonnes) : "",
          cropTypes: data.storageProfile?.cropTypes ?? "",
          temperatureRange: data.storageProfile?.temperatureRange ?? ""
        });
      })
      .catch((err) => {
        if (!cancelled) setFormError(formatApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key: keyof typeof emptyForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleUpload = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      set("avatarUrl", url);
      success("Profile photo uploaded.");
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!profile) return;
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+91/, ""))) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      avatarUrl: form.avatarUrl || undefined
    };

    if (profile.role === "FARMER") {
      Object.assign(payload, {
        village: form.village.trim() || undefined,
        district: form.district,
        state: form.state,
        farmLocation: form.farmLocation.trim() || undefined,
        bio: form.bio.trim() || undefined
      });
    }
    if (profile.role === "BUYER") {
      Object.assign(payload, {
        businessName: form.businessName.trim() || undefined,
        businessType: form.businessType,
        deliveryLocation: form.deliveryLocation.trim() || undefined
      });
    }
    if (profile.role === "TRANSPORT") {
      Object.assign(payload, {
        vehicleType: form.vehicleType,
        capacity: form.capacity.trim() || undefined,
        serviceArea: form.serviceArea.trim() || undefined,
        charges: form.charges ? Number(form.charges) : undefined
      });
    }
    if (profile.role === "STORAGE") {
      Object.assign(payload, {
        facilityName: form.facilityName.trim() || undefined,
        ownerName: form.ownerName.trim() || undefined,
        location: form.location.trim() || undefined,
        capacityTonnes: form.capacityTonnes ? Number(form.capacityTonnes) : undefined,
        availableTonnes: form.availableTonnes ? Number(form.availableTonnes) : undefined,
        cropTypes: form.cropTypes.trim() || undefined,
        temperatureRange: form.temperatureRange.trim() || undefined
      });
    }

    setBusy(true);
    try {
      await apiFetch("/api/profile", { method: "PUT", body: JSON.stringify(payload) });
      success("Profile updated.");
      onSaved?.();
    } catch (err) {
      const message = formatApiError(err);
      setFormError(message);
      error(message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
        <div className="skeleton h-5 w-40" />
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-10 w-2/3" />
      </div>
    );
  }

  if (!profile) {
    return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError ?? "Could not load your profile."}</p>;
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 overflow-hidden rounded-2xl bg-mist">
            {form.avatarUrl ? (
              <SmartImage src={form.avatarUrl} alt={form.name} />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-forest/35">
                <UserRound className="h-6 w-6" />
              </span>
            )}
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-forest">{profile.name}</p>
            <p className="text-xs text-ink/50">{profile.email}</p>
            <Badge tone="mist" className="mt-1">{ROLE_LABELS[profile.role]}</Badge>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-mist">
          {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
          {uploading ? "Uploading…" : "Change photo"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => handleUpload(event.target.files?.[0])}
          />
        </label>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name" required>
          <Input id="profile-name" value={form.name} onChange={(event) => set("name", event.target.value)} maxLength={80} required />
        </Field>
        <Field label="Mobile number" htmlFor="profile-phone" required hint="Visible only to the other party in an accepted order.">
          <Input id="profile-phone" value={form.phone} onChange={(event) => set("phone", event.target.value)} inputMode="numeric" maxLength={13} required />
        </Field>
        <Field label="Email (read-only)" htmlFor="profile-email">
          <Input id="profile-email" value={profile.email} readOnly disabled />
        </Field>
      </div>

      {profile.role === "FARMER" && (
        <div className="mt-5 border-t border-forest/10 pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-forest/60">Farm profile</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Village" htmlFor="profile-village">
              <Input id="profile-village" value={form.village} onChange={(event) => set("village", event.target.value)} maxLength={100} />
            </Field>
            <Field label="District" htmlFor="profile-district">
              <Select id="profile-district" value={form.district} onChange={(event) => set("district", event.target.value)}>
                {Object.keys(DISTRICTS).sort().map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="State" htmlFor="profile-state">
              <Select id="profile-state" value={form.state} onChange={(event) => set("state", event.target.value)}>
                {INDIAN_STATES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Farm location" htmlFor="profile-farm-location">
              <Input id="profile-farm-location" value={form.farmLocation} onChange={(event) => set("farmLocation", event.target.value)} maxLength={200} />
            </Field>
            <Field label="About your farm" htmlFor="profile-bio" className="sm:col-span-2">
              <Textarea id="profile-bio" rows={3} value={form.bio} onChange={(event) => set("bio", event.target.value)} maxLength={600} />
            </Field>
          </div>
        </div>
      )}

      {profile.role === "BUYER" && (
        <div className="mt-5 border-t border-forest/10 pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-forest/60">Business profile</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Business name" htmlFor="profile-business">
              <Input id="profile-business" value={form.businessName} onChange={(event) => set("businessName", event.target.value)} maxLength={150} />
            </Field>
            <Field label="Business type" htmlFor="profile-business-type">
              <Select id="profile-business-type" value={form.businessType} onChange={(event) => set("businessType", event.target.value)}>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </Select>
            </Field>
            <Field label="Delivery location" htmlFor="profile-delivery" className="sm:col-span-2">
              <Input id="profile-delivery" value={form.deliveryLocation} onChange={(event) => set("deliveryLocation", event.target.value)} maxLength={200} />
            </Field>
          </div>
        </div>
      )}

      {profile.role === "TRANSPORT" && (
        <div className="mt-5 border-t border-forest/10 pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-forest/60">Vehicle profile</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Vehicle type" htmlFor="profile-vehicle">
              <Select id="profile-vehicle" value={form.vehicleType} onChange={(event) => set("vehicleType", event.target.value)}>
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </Select>
            </Field>
            <Field label="Capacity" htmlFor="profile-capacity">
              <Input id="profile-capacity" value={form.capacity} onChange={(event) => set("capacity", event.target.value)} maxLength={80} />
            </Field>
            <Field label="Service area" htmlFor="profile-service">
              <Input id="profile-service" value={form.serviceArea} onChange={(event) => set("serviceArea", event.target.value)} maxLength={200} />
            </Field>
            <Field label="Indicative charge (₹/km)" htmlFor="profile-charges">
              <Input id="profile-charges" type="number" min="0" step="0.5" value={form.charges} onChange={(event) => set("charges", event.target.value)} />
            </Field>
          </div>
        </div>
      )}

      {profile.role === "STORAGE" && (
        <div className="mt-5 border-t border-forest/10 pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-forest/60">Facility profile</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Facility name" htmlFor="profile-facility">
              <Input id="profile-facility" value={form.facilityName} onChange={(event) => set("facilityName", event.target.value)} maxLength={150} />
            </Field>
            <Field label="Owner name" htmlFor="profile-owner">
              <Input id="profile-owner" value={form.ownerName} onChange={(event) => set("ownerName", event.target.value)} maxLength={120} />
            </Field>
            <Field label="Location" htmlFor="profile-location" className="sm:col-span-2">
              <Input id="profile-location" value={form.location} onChange={(event) => set("location", event.target.value)} maxLength={200} />
            </Field>
            <Field label="Total capacity (tonnes)" htmlFor="profile-capacity-tonnes">
              <Input id="profile-capacity-tonnes" type="number" min="0" step="1" value={form.capacityTonnes} onChange={(event) => set("capacityTonnes", event.target.value)} />
            </Field>
            <Field label="Available now (tonnes)" htmlFor="profile-available-tonnes">
              <Input id="profile-available-tonnes" type="number" min="0" step="1" value={form.availableTonnes} onChange={(event) => set("availableTonnes", event.target.value)} />
            </Field>
            <Field label="Suitable crops" htmlFor="profile-crop-types">
              <Input id="profile-crop-types" value={form.cropTypes} onChange={(event) => set("cropTypes", event.target.value)} maxLength={300} />
            </Field>
            <Field label="Temperature range" htmlFor="profile-temp">
              <Input id="profile-temp" value={form.temperatureRange} onChange={(event) => set("temperatureRange", event.target.value)} maxLength={80} />
            </Field>
          </div>
        </div>
      )}

      {formError && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>
      )}

      <div className="mt-5 flex flex-col gap-2 border-t border-forest/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
          <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-leaf" />
          Your phone number is only shared inside accepted orders. Changing it does not expose it publicly.
        </p>
        <Button type="submit" loading={busy} disabled={uploading}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
