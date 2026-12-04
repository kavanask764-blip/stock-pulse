"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Sprout } from "lucide-react";
import { Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError, uploadImage } from "@/lib/client";
import { CROP_CATALOG } from "@/lib/crop-catalog";
import { DISTRICTS } from "@/lib/indian-markets";
import { INDIAN_STATES, QUALITY_GRADES, UNITS } from "@/lib/constants";
import type { CropListing, SessionUser } from "@/types";

type Category = { id: string; name: string; slug?: string };

const today = () => new Date().toISOString().slice(0, 10);

export function ListingForm({
  open,
  listing,
  categories,
  user,
  onClose,
  onSaved
}: {
  open: boolean;
  listing: CropListing | null;
  categories: Category[];
  user: SessionUser;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { success, error } = useToast();
  const [cropName, setCropName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("quintal");
  const [price, setPrice] = useState("");
  const [quality, setQuality] = useState("A");
  const [harvestDate, setHarvestDate] = useState(today());
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("Karnataka");
  const [pickupLocation, setPickupLocation] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (listing) {
      setCropName(listing.cropName);
      setCategoryId(listing.categoryId);
      setQuantity(String(listing.quantity));
      setUnit(listing.unit);
      setPrice(String(listing.expectedPrice));
      setQuality(listing.quality);
      setHarvestDate(new Date(listing.harvestDate).toISOString().slice(0, 10));
      setVillage(listing.village);
      setDistrict(listing.district);
      setState(listing.state);
      setPickupLocation(listing.pickupLocation);
      setDescription(listing.description ?? "");
      setImageUrl(listing.imageUrl ?? "");
    } else {
      const profile = user.farmerProfile;
      setCropName("");
      setCategoryId(categories[0]?.id ?? "");
      setQuantity("");
      setUnit("quintal");
      setPrice("");
      setQuality("A");
      setHarvestDate(today());
      setVillage(profile?.village ?? "");
      setDistrict(profile?.district ?? "Mysuru");
      setState(profile?.state ?? "Karnataka");
      setPickupLocation(profile?.farmLocation ?? "");
      setDescription("");
      setImageUrl("");
    }
  }, [open, listing, categories, user]);

  const applyCatalog = (name: string) => {
    setCropName(name);
    const match = CROP_CATALOG.find((crop) => crop.name.toLowerCase() === name.trim().toLowerCase());
    if (!match) return;
    setUnit(match.unit);
    setPrice(String(match.pricePerKg));
    setImageUrl(match.image);
    const category = categories.find((item) => item.name.toLowerCase() === match.category.toLowerCase());
    if (category) setCategoryId(category.id);
  };

  const handleUpload = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setImageUrl(url);
      success("Crop photo uploaded.");
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!cropName.trim() || !categoryId) return setFormError("Choose a crop name and category.");
    if (Number(quantity) <= 0) return setFormError("Enter the available quantity.");
    if (Number(price) <= 0) return setFormError("Enter the asking price per kg.");
    if (!village.trim() || !pickupLocation.trim()) return setFormError("Add the village and pickup location.");

    const payload = {
      cropName: cropName.trim(),
      categoryId,
      imageUrl: imageUrl || undefined,
      description: description.trim() || undefined,
      quantity: Number(quantity),
      unit,
      expectedPrice: Number(price),
      quality,
      harvestDate: new Date(`${harvestDate}T12:00:00`).toISOString(),
      village: village.trim(),
      district,
      state,
      pickupLocation: pickupLocation.trim(),
      status: listing?.status === "PAUSED" ? "PAUSED" : "ACTIVE"
    };

    setBusy(true);
    try {
      await apiFetch(listing ? `/api/crops/${listing.id}` : "/api/crops", {
        method: listing ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      success(listing ? "Listing updated." : "Crop listed on the marketplace.");
      onSaved();
      onClose();
    } catch (err) {
      const message = formatApiError(err);
      setFormError(message);
      error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={listing ? "Edit crop listing" : "List a crop"}
      description="Buyers see the quantity, grade and asking price. Your phone number stays hidden until you accept an offer."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button size="sm" onClick={submit} loading={busy} disabled={uploading}>
            {listing ? "Save changes" : "Publish listing"}
          </Button>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Crop name" htmlFor="listing-crop" required hint="Start typing; matching crops auto-fill a photo and typical unit.">
            <Input
              id="listing-crop"
              list="crop-catalog"
              value={cropName}
              onChange={(event) => applyCatalog(event.target.value)}
              placeholder="e.g. Tomato, Ragi, Mango"
              maxLength={80}
              required
            />
            <datalist id="crop-catalog">
              {CROP_CATALOG.map((crop) => (
                <option key={crop.slug} value={crop.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Category" htmlFor="listing-category" required>
            <Select id="listing-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity available" htmlFor="listing-qty" required>
            <Input
              id="listing-qty"
              type="number"
              min="0.5"
              step="0.5"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
          </Field>
          <Field label="Unit" htmlFor="listing-unit" required>
            <Select id="listing-unit" value={unit} onChange={(event) => setUnit(event.target.value)}>
              {UNITS.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Asking price (₹ per kg)" htmlFor="listing-price" required hint="All offers are compared per kg.">
            <Input
              id="listing-price"
              type="number"
              min="0.5"
              step="0.5"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
            />
          </Field>
          <Field label="Quality grade" htmlFor="listing-quality" required>
            <Select id="listing-quality" value={quality} onChange={(event) => setQuality(event.target.value)}>
              {QUALITY_GRADES.map((grade) => (
                <option key={grade} value={grade}>Grade {grade}</option>
              ))}
            </Select>
          </Field>
          <Field label="Harvest date" htmlFor="listing-harvest" required>
            <Input
              id="listing-harvest"
              type="date"
              max={today()}
              value={harvestDate}
              onChange={(event) => setHarvestDate(event.target.value)}
              required
            />
          </Field>
          <Field label="Packaging / notes" htmlFor="listing-desc" className="sm:col-span-2">
            <Textarea
              id="listing-desc"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1200}
              placeholder="Grading, packing, bag weight, payment terms, collection preferences."
            />
          </Field>
        </div>

        <div className="rounded-xl border border-forest/10 bg-canvas/60 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-forest/60">Pickup location</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Field label="Village" htmlFor="listing-village" required>
              <Input id="listing-village" value={village} onChange={(event) => setVillage(event.target.value)} maxLength={100} required />
            </Field>
            <Field label="District" htmlFor="listing-district" required>
              <Select id="listing-district" value={district} onChange={(event) => setDistrict(event.target.value)}>
                {Object.keys(DISTRICTS).sort().map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="State" htmlFor="listing-state" required>
              <Select id="listing-state" value={state} onChange={(event) => setState(event.target.value)}>
                {INDIAN_STATES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Pickup landmark" htmlFor="listing-pickup" required>
              <Input
                id="listing-pickup"
                value={pickupLocation}
                onChange={(event) => setPickupLocation(event.target.value)}
                maxLength={200}
                required
              />
            </Field>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-dashed border-forest/20 bg-white p-3 sm:flex-row sm:items-center">
          <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-mist">
            {imageUrl ? (
              <SmartImage src={imageUrl} alt="Crop preview" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-forest/30">
                <Sprout className="h-6 w-6" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-forest">Crop photo</p>
            <p className="text-[10px] text-ink/45">
              Upload a real photo of this harvest (JPG/PNG/WebP, max 5 MB). If it fails to load, a labelled fallback is shown.
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => imageInput.current?.click()} loading={uploading}>
                <ImagePlus className="h-3.5 w-3.5" /> Upload photo
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setImageUrl(CROP_CATALOG.find((crop) => crop.name.toLowerCase() === cropName.trim().toLowerCase())?.image ?? "")}>
                Use catalogue image
              </Button>
              {imageUrl && (
                <Button type="button" variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setImageUrl("")}>
                  Remove
                </Button>
              )}
            </div>
            <input
              ref={imageInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => handleUpload(event.target.files?.[0])}
            />
          </div>
          {uploading && <Loader2 className="h-5 w-5 animate-spin text-leaf" />}
        </div>

        {formError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>
        )}
        <p className="text-[10px] leading-relaxed text-ink/40">
          Publishing makes this listing visible to signed-in buyers. Farm GPS coordinates are never shown publicly.
        </p>
      </form>
    </Modal>
  );
}
