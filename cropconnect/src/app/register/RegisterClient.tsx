"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Leaf,
  Loader2,
  MapPin,
  ShieldCheck,
  Sprout,
  Tractor,
  Truck,
  UserRound,
  Warehouse
} from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { Logo } from "@/components/layout/Logo";
import { SmartImage } from "@/components/ui/SmartImage";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError, uploadImage } from "@/lib/client";
import {
  BUSINESS_TYPES,
  INDIAN_STATES,
  VEHICLE_TYPES,
  type Role
} from "@/lib/constants";
import { DISTRICTS } from "@/lib/indian-markets";

type RegisterRole = "FARMER" | "BUYER" | "TRANSPORT" | "STORAGE";

const ROLE_CARDS: Array<{
  value: RegisterRole;
  title: string;
  blurb: string;
  icon: typeof Sprout;
}> = [
  { value: "FARMER", title: "Farmer", blurb: "List harvests and negotiate with buyers directly.", icon: Sprout },
  { value: "BUYER", title: "Buyer", blurb: "Source produce from verified farms and make offers.", icon: Briefcase },
  { value: "TRANSPORT", title: "Transport", blurb: "Offer trucks and fulfil crop pickup requests.", icon: Truck },
  { value: "STORAGE", title: "Storage", blurb: "List cold rooms, warehouses and available capacity.", icon: Warehouse }
];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  avatarUrl: "",
  village: "",
  district: "Mysuru",
  state: "Karnataka",
  farmLocation: "",
  bio: "",
  farmLat: "",
  farmLng: "",
  businessName: "",
  businessType: "Retailer",
  deliveryLocation: "",
  vehicleType: "Mini Truck (Tata Ace)",
  capacity: "",
  serviceArea: "",
  charges: "",
  vehiclePhoto: "",
  description: "",
  facilityName: "",
  ownerName: "",
  contactNumber: "",
  location: "",
  cropTypes: "Vegetables, Fruits",
  temperatureRange: "2°C to 8°C",
  capacityTonnes: "",
  availableTonnes: "",
  facilityPhoto: ""
};

export function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const { success, error: toastError } = useToast();

  const queryRole = (searchParams.get("role") ?? "farmer").toUpperCase();
  const initialRole: RegisterRole = ["FARMER", "BUYER", "TRANSPORT", "STORAGE"].includes(queryRole)
    ? (queryRole as RegisterRole)
    : "FARMER";

  const [role, setRole] = useState<RegisterRole>(initialRole);
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setFormError(null);
  }, [role]);

  const set = (key: keyof typeof initialForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const avatarPreview = role === "TRANSPORT" ? form.vehiclePhoto : role === "STORAGE" ? form.facilityPhoto : form.avatarUrl;

  const districts = useMemo(() => Object.keys(DISTRICTS).sort(), []);

  const handleUpload = async (key: "avatarUrl" | "vehiclePhoto" | "facilityPhoto", file?: File | null) => {
    if (!file) return;
    setUploading(key);
    try {
      const url = await uploadImage(file);
      set(key, url);
      success("Photo uploaded.");
    } catch (err) {
      toastError(formatApiError(err));
    } finally {
      setUploading(null);
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toastError("This browser does not support geolocation.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({
          ...current,
          farmLat: position.coords.latitude.toFixed(6),
          farmLng: position.coords.longitude.toFixed(6)
        }));
        setLocating(false);
        success("Farm coordinates captured.");
      },
      () => {
        setLocating(false);
        toastError("Could not read your location. You can leave coordinates blank.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (form.name.trim().length < 2) return setFormError("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setFormError("Enter a valid email address.");
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+91/, ""))) {
      return setFormError("Enter a valid 10-digit Indian mobile number.");
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      return setFormError("Password must be at least 8 characters and include a letter and a number.");
    }
    if (form.password !== form.confirmPassword) return setFormError("Passwords do not match.");

    if (role === "FARMER" && (!form.village.trim() || !form.farmLocation.trim())) {
      return setFormError("Add your village and farm location so buyers know where to collect.");
    }
    if (role === "BUYER" && (!form.businessName.trim() || !form.deliveryLocation.trim())) {
      return setFormError("Add your business name and usual delivery location.");
    }
    if (role === "TRANSPORT" && (!form.capacity.trim() || !form.serviceArea.trim() || !form.charges)) {
      return setFormError("Add vehicle capacity, service area and indicative charges.");
    }
    if (
      role === "STORAGE" &&
      (!form.facilityName.trim() ||
        !form.ownerName.trim() ||
        !/^[6-9]\d{9}$/.test(form.contactNumber.replace(/[\s-]/g, "")) ||
        !form.location.trim() ||
        !form.capacityTonnes ||
        !form.charges)
    ) {
      return setFormError("Complete the facility name, owner, contact number, location, capacity and charges.");
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      role
    };

    if (role === "FARMER") {
      Object.assign(payload, {
        avatarUrl: form.avatarUrl || undefined,
        village: form.village.trim(),
        district: form.district,
        state: form.state,
        farmLocation: form.farmLocation.trim(),
        bio: form.bio.trim() || undefined,
        ...(form.farmLat && form.farmLng
          ? { farmLat: Number(form.farmLat), farmLng: Number(form.farmLng) }
          : {})
      });
    }
    if (role === "BUYER") {
      Object.assign(payload, {
        avatarUrl: form.avatarUrl || undefined,
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        deliveryLocation: form.deliveryLocation.trim()
      });
    }
    if (role === "TRANSPORT") {
      Object.assign(payload, {
        vehicleType: form.vehicleType,
        capacity: form.capacity.trim(),
        serviceArea: form.serviceArea.trim(),
        charges: Number(form.charges),
        description: form.description.trim() || undefined,
        vehiclePhoto: form.vehiclePhoto || undefined
      });
    }
    if (role === "STORAGE") {
      Object.assign(payload, {
        facilityName: form.facilityName.trim(),
        ownerName: form.ownerName.trim(),
        contactNumber: form.contactNumber.trim(),
        location: form.location.trim(),
        district: form.district,
        state: form.state,
        cropTypes: form.cropTypes.trim(),
        temperatureRange: form.temperatureRange.trim(),
        capacityTonnes: Number(form.capacityTonnes),
        availableTonnes: Number(form.availableTonnes || form.capacityTonnes),
        charges: Number(form.charges),
        facilityPhoto: form.facilityPhoto || undefined
      });
    }

    setBusy(true);
    try {
      const data = await apiFetch<{ redirectTo: string; user: { name: string; role: Role } }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      await refresh();
      success(`Welcome to CropConnect, ${data.user.name.split(" ")[0]}.`);
      const next = searchParams.get("next");
      router.push(next || data.redirectTo || "/dashboard");
      router.refresh();
    } catch (err) {
      const message = formatApiError(err);
      setFormError(message);
      toastError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-7rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest lg:block">
        <SmartImage
          src="/assets/people/story-2.jpg"
          alt="Indian woman farmer standing in a field"
          className="absolute inset-0 h-full w-full object-cover opacity-65"
          eager
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2416] via-[#0c2416]/70 to-[#0c2416]/30" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <Logo light />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">Join the direct market</p>
            <h2 className="mt-3 max-w-md font-display text-3xl font-semibold leading-tight text-white">
              Your harvest. Your price. Your choice.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65">
              Create a free account to list crops, receive transparent offers, arrange transport and storage, and
              share contact details only when you accept a deal.
            </p>
            <div className="mt-6 space-y-2 text-xs text-white/55">
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-harvest" /> No platform commission on demo trades.</p>
              <p className="flex items-center gap-2"><BadgeCheck className="h-3.5 w-3.5 text-harvest" /> Passwords hashed; private data stays private.</p>
              <p className="flex items-center gap-2"><Leaf className="h-3.5 w-3.5 text-harvest" /> Works on low-bandwidth mobile connections.</p>
            </div>
          </div>
          <p className="text-[10px] text-white/35">Demonstration build · Sample prices are labelled.</p>
        </div>
      </div>

      <div className="flex items-start justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-xl">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="mt-6 lg:mt-0">
            <p className="eyebrow mb-2">Create your account</p>
            <h1 className="font-display text-3xl font-semibold text-forest">Join CropConnect</h1>
            <p className="mt-2 text-sm text-ink/55">
              Already registered? <Link href="/login" className="link-underline">Sign in instead</Link>
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {ROLE_CARDS.map((card) => {
              const active = role === card.value;
              return (
                <button
                  key={card.value}
                  type="button"
                  onClick={() => setRole(card.value)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-leaf bg-mist/70 shadow-[0_0_0_3px_rgba(35,139,69,0.08)]"
                      : "border-forest/10 bg-white hover:border-leaf/40"
                  }`}
                  aria-pressed={active}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      active ? "bg-forest text-harvest" : "bg-mist text-forest"
                    }`}
                  >
                    <card.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-forest">{card.title}</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-ink/50">{card.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="rounded-2xl border border-forest/10 bg-white p-4 sm:p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-forest/60">
                <UserRound className="h-3.5 w-3.5" /> Your account
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Full name" htmlFor="reg-name" required>
                  <Input id="reg-name" value={form.name} onChange={(event) => set("name", event.target.value)} autoComplete="name" maxLength={80} required />
                </Field>
                <Field label="Mobile number" htmlFor="reg-phone" required hint="Used only inside accepted orders.">
                  <Input
                    id="reg-phone"
                    value={form.phone}
                    onChange={(event) => set("phone", event.target.value)}
                    inputMode="numeric"
                    placeholder="10-digit mobile"
                    autoComplete="tel"
                    maxLength={13}
                    required
                  />
                </Field>
                <Field label="Email address" htmlFor="reg-email" required>
                  <Input id="reg-email" type="email" value={form.email} onChange={(event) => set("email", event.target.value)} autoComplete="email" required />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Password" htmlFor="reg-password" required>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(event) => set("password", event.target.value)}
                        autoComplete="new-password"
                        className="pr-9"
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-ink/40 hover:bg-mist"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </Field>
                  <Field label="Confirm" htmlFor="reg-confirm" required>
                    <Input
                      id="reg-confirm"
                      type={showPassword ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(event) => set("confirmPassword", event.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                  </Field>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-ink/40">At least 8 characters, with a letter and a number.</p>
            </div>

            <div className="rounded-2xl border border-forest/10 bg-white p-4 sm:p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-forest/60">
                {role === "FARMER" ? <Tractor className="h-3.5 w-3.5" /> : role === "BUYER" ? <Building2 className="h-3.5 w-3.5" /> : role === "TRANSPORT" ? <Truck className="h-3.5 w-3.5" /> : <Warehouse className="h-3.5 w-3.5" />}
                {role === "FARMER" ? "Farm details" : role === "BUYER" ? "Business details" : role === "TRANSPORT" ? "Vehicle details" : "Facility details"}
              </p>

              {role === "FARMER" && (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Village" htmlFor="reg-village" required>
                      <Input id="reg-village" value={form.village} onChange={(event) => set("village", event.target.value)} required maxLength={100} />
                    </Field>
                    <Field label="District" htmlFor="reg-district" required>
                      <Select id="reg-district" value={form.district} onChange={(event) => set("district", event.target.value)}>
                        {districts.map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="State" htmlFor="reg-state" required>
                      <Select id="reg-state" value={form.state} onChange={(event) => set("state", event.target.value)}>
                        {INDIAN_STATES.map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Farm location / landmark" htmlFor="reg-farm-location" required>
                      <Input
                        id="reg-farm-location"
                        value={form.farmLocation}
                        onChange={(event) => set("farmLocation", event.target.value)}
                        placeholder="Village, taluk, nearest road"
                        maxLength={200}
                        required
                      />
                    </Field>
                  </div>
                  <Field label="About your farm (optional)" htmlFor="reg-bio">
                    <Textarea id="reg-bio" rows={3} value={form.bio} onChange={(event) => set("bio", event.target.value)} maxLength={600} placeholder="Crops grown, farming practices, certifications, typical volumes." />
                  </Field>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-canvas px-3 py-2.5">
                    <Button type="button" variant="secondary" size="sm" onClick={detectLocation} loading={locating}>
                      <MapPin className="h-3.5 w-3.5" /> Use my farm GPS
                    </Button>
                    {form.farmLat && form.farmLng ? (
                      <span className="text-[10px] text-ink/55">
                        Captured {form.farmLat}, {form.farmLng} — not shown publicly.
                      </span>
                    ) : (
                      <span className="text-[10px] text-ink/45">Optional. Used only for distance estimates and consented live sharing.</span>
                    )}
                  </div>
                </div>
              )}

              {role === "BUYER" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Business name" htmlFor="reg-business" required>
                    <Input id="reg-business" value={form.businessName} onChange={(event) => set("businessName", event.target.value)} required maxLength={150} />
                  </Field>
                  <Field label="Business type" htmlFor="reg-business-type" required>
                    <Select id="reg-business-type" value={form.businessType} onChange={(event) => set("businessType", event.target.value)}>
                      {BUSINESS_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Usual delivery location" htmlFor="reg-delivery" className="sm:col-span-2" required hint="Shop, warehouse or processing unit with city and PIN.">
                    <Input
                      id="reg-delivery"
                      value={form.deliveryLocation}
                      onChange={(event) => set("deliveryLocation", event.target.value)}
                      placeholder="e.g. FreshBasket store, Indiranagar, Bengaluru 560038"
                      maxLength={200}
                      required
                    />
                  </Field>
                </div>
              )}

              {role === "TRANSPORT" && (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Vehicle type" htmlFor="reg-vehicle" required>
                      <Select id="reg-vehicle" value={form.vehicleType} onChange={(event) => set("vehicleType", event.target.value)}>
                        {VEHICLE_TYPES.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Capacity" htmlFor="reg-capacity" required>
                      <Input id="reg-capacity" value={form.capacity} onChange={(event) => set("capacity", event.target.value)} placeholder="e.g. 2 tonnes / 750 kg" maxLength={80} required />
                    </Field>
                    <Field label="Service area" htmlFor="reg-service" required>
                      <Input id="reg-service" value={form.serviceArea} onChange={(event) => set("serviceArea", event.target.value)} placeholder="e.g. Mysuru, Mandya, Bengaluru" maxLength={200} required />
                    </Field>
                    <Field label="Indicative charge (₹/km)" htmlFor="reg-charges" required>
                      <Input id="reg-charges" type="number" min="0" step="0.5" value={form.charges} onChange={(event) => set("charges", event.target.value)} required />
                    </Field>
                  </div>
                  <Field label="Description (optional)" htmlFor="reg-transport-desc">
                    <Textarea id="reg-transport-desc" rows={2} value={form.description} onChange={(event) => set("description", event.target.value)} maxLength={600} placeholder="Refrigeration, tarpaulin, loading help, routes covered." />
                  </Field>
                </div>
              )}

              {role === "STORAGE" && (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Facility name" htmlFor="reg-facility" required>
                      <Input id="reg-facility" value={form.facilityName} onChange={(event) => set("facilityName", event.target.value)} required maxLength={150} />
                    </Field>
                    <Field label="Owner name" htmlFor="reg-owner" required>
                      <Input id="reg-owner" value={form.ownerName} onChange={(event) => set("ownerName", event.target.value)} required maxLength={120} />
                    </Field>
                    <Field label="Contact number" htmlFor="reg-storage-phone" required>
                      <Input id="reg-storage-phone" value={form.contactNumber} onChange={(event) => set("contactNumber", event.target.value)} inputMode="numeric" maxLength={13} required />
                    </Field>
                    <Field label="District" htmlFor="reg-storage-district" required>
                      <Select id="reg-storage-district" value={form.district} onChange={(event) => set("district", event.target.value)}>
                        {districts.map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Facility address" htmlFor="reg-storage-location" className="sm:col-span-2" required>
                      <Input id="reg-storage-location" value={form.location} onChange={(event) => set("location", event.target.value)} placeholder="Industrial area, road, town" maxLength={200} required />
                    </Field>
                    <Field label="Suitable crop types" htmlFor="reg-crop-types" required>
                      <Input id="reg-crop-types" value={form.cropTypes} onChange={(event) => set("cropTypes", event.target.value)} maxLength={300} required />
                    </Field>
                    <Field label="Temperature range" htmlFor="reg-temp" required>
                      <Input id="reg-temp" value={form.temperatureRange} onChange={(event) => set("temperatureRange", event.target.value)} placeholder="e.g. 2°C to 8°C" maxLength={80} required />
                    </Field>
                    <Field label="Total capacity (tonnes)" htmlFor="reg-capacity-tonnes" required>
                      <Input id="reg-capacity-tonnes" type="number" min="0" step="1" value={form.capacityTonnes} onChange={(event) => set("capacityTonnes", event.target.value)} required />
                    </Field>
                    <Field label="Available now (tonnes)" htmlFor="reg-available-tonnes" hint="Defaults to total capacity if blank.">
                      <Input id="reg-available-tonnes" type="number" min="0" step="1" value={form.availableTonnes} onChange={(event) => set("availableTonnes", event.target.value)} />
                    </Field>
                    <Field label="Charges (₹/tonne/month)" htmlFor="reg-storage-charges" required>
                      <Input id="reg-storage-charges" type="number" min="0" step="50" value={form.charges} onChange={(event) => set("charges", event.target.value)} required />
                    </Field>
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-forest/20 bg-canvas/70 p-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-mist">
                  {avatarPreview ? (
                    <SmartImage src={avatarPreview} alt="Selected photo preview" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-forest/30">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-forest">
                    {role === "TRANSPORT" ? "Vehicle photo" : role === "STORAGE" ? "Facility photo" : "Profile photo"} <span className="font-normal text-ink/40">(optional, JPG/PNG/WebP, max 5 MB)</span>
                  </p>
                  <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-forest/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-forest transition hover:bg-mist">
                    {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
                    {uploading ? "Uploading…" : "Choose image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(event) =>
                        handleUpload(
                          role === "TRANSPORT" ? "vehiclePhoto" : role === "STORAGE" ? "facilityPhoto" : "avatarUrl",
                          event.target.files?.[0]
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            {formError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">{formError}</p>
            )}

            <Button type="submit" full size="lg" loading={busy}>
              Create {ROLE_CARDS.find((card) => card.value === role)?.title.toLowerCase()} account
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-center text-[10px] leading-relaxed text-ink/40">
              By registering you agree to keep sample market data clearly labelled and to share contact or location
              details only with consent. <Link href="/about#data" className="font-semibold text-leaf hover:underline">Data policy</Link>
            </p>
          </form>

          <div className="mt-6 flex items-center justify-between text-xs">
            <Link href="/" className="inline-flex items-center gap-1 text-ink/50 transition hover:text-forest">
              <ArrowLeft className="h-3.5 w-3.5" /> Back home
            </Link>
            <span className="inline-flex items-center gap-1 text-ink/40">
              <CheckCircle2 className="h-3.5 w-3.5 text-leaf" /> Free to join
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
