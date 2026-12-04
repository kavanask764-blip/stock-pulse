"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Calculator, Info, MapPin, TrendingUp } from "lucide-react";
import { Badge, Button, Field, Input, Select, Spinner } from "@/components/ui";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { formatINR, formatNumber } from "@/lib/utils";
import { DISTRICTS } from "@/lib/indian-markets";

type Opportunity = {
  marketName: string;
  district: string;
  state: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  distanceKm: number | null;
  gross: number;
  transportCost: number | null;
  commission: number;
  hamali: number;
  totalCosts: number;
  estimatedNet: number;
  netPerQuintal: number;
};

type AdvisorResult = {
  cropName: string;
  district: string;
  quantityQuintals: number;
  date: string;
  mode: "SAMPLE";
  notice: string;
  assumptions: string[];
  opportunities: Opportunity[];
};

export function SellAdvisor() {
  const { error } = useToast();
  const [crops, setCrops] = useState<string[]>([]);
  const [cropName, setCropName] = useState("Tomato");
  const [district, setDistrict] = useState("Mysuru");
  const [quantity, setQuantity] = useState("10");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AdvisorResult | null>(null);

  useEffect(() => {
    apiFetch<{ crops: string[] }>("/api/market-prices/markets")
      .then((data) => {
        if (data.crops.length) {
          setCrops(data.crops);
          setCropName((current) => (data.crops.includes(current) ? current : data.crops[0]));
        }
      })
      .catch(() => setCrops(Object.keys(DISTRICTS).length ? [] : []));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const params = new URLSearchParams({ cropName, district, quantity });
      const data = await apiFetch<AdvisorResult>(`/api/market-prices/advisor?${params.toString()}`);
      setResult(data);
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const districts = Object.keys(DISTRICTS).sort();

  return (
    <div id="advisor" className="scroll-mt-24">
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <form onSubmit={submit} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-harvest">
              <Calculator className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-semibold text-forest">Where should I sell my crops?</h3>
              <p className="text-[11px] text-ink/50">Compare nearby mandis after transport and commission.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Crop" htmlFor="advisor-crop">
              <Select id="advisor-crop" value={cropName} onChange={(event) => setCropName(event.target.value)}>
                {(crops.length ? crops : ["Tomato", "Onion", "Potato", "Ragi", "Wheat"]).map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Your district" htmlFor="advisor-district">
              <Select id="advisor-district" value={district} onChange={(event) => setDistrict(event.target.value)}>
                {districts.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Quantity (quintals)"
              htmlFor="advisor-qty"
              hint="1 quintal = 100 kg"
              className="sm:col-span-2"
            >
              <Input
                id="advisor-qty"
                type="number"
                min="0.5"
                step="0.5"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
            </Field>
          </div>

          <Button type="submit" full loading={loading} className="mt-4">
            Compare markets <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/45">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-harvest" />
            Uses the bundled sample dataset and simplified cost assumptions. It is a planning aid, not a
            guarantee of price or profit. Always verify with the mandi.
          </p>
        </form>

        <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
          {!result ? (
            <div className="flex h-full min-h-[18rem] flex-col items-center justify-center rounded-xl border border-dashed border-forest/15 bg-canvas/50 px-6 text-center">
              <TrendingUp className="h-8 w-8 text-leaf/50" />
              <p className="mt-3 font-display text-base font-semibold text-forest">Your ranked options appear here</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink/50">
                We estimate gross value, road distance, transport, mandi commission and hamali, then rank by
                estimated net realisation.
              </p>
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-leaf">Planning estimate</p>
                  <h3 className="font-display text-lg font-semibold text-forest">
                    {result.cropName} · {formatNumber(result.quantityQuintals)} quintals
                  </h3>
                  <p className="text-[11px] text-ink/45">
                    From {result.district} · sample date {new Date(result.date).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <Badge tone="harvest">Sample data</Badge>
              </div>

              <div className="mt-4 space-y-2.5">
                {result.opportunities.map((item, index) => (
                  <div
                    key={`${item.marketName}-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-forest/10 bg-canvas/50 p-3"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest text-xs font-bold text-harvest">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-forest">{item.marketName}</p>
                      <p className="flex items-center gap-1 text-[10px] text-ink/45">
                        <MapPin className="h-3 w-3" /> {item.district}, {item.state}
                        {item.distanceKm ? ` · ${item.distanceKm} km` : ""}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink/45">
                        Modal {formatINR(item.modalPrice)}/qtl · costs {formatINR(item.totalCosts)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-base font-bold text-forest">{formatINR(item.estimatedNet)}</p>
                      <p className="text-[9px] uppercase tracking-wide text-ink/40">est. net</p>
                    </div>
                  </div>
                ))}
              </div>

              <details className="mt-4 rounded-xl border border-forest/10 bg-mist/40 px-3 py-2.5">
                <summary className="cursor-pointer text-xs font-semibold text-forest">Cost assumptions</summary>
                <ul className="mt-2 space-y-1 text-[10px] leading-relaxed text-ink/55">
                  {result.assumptions.map((assumption) => (
                    <li key={assumption} className="flex gap-1.5">
                      <span className="text-leaf">•</span> {assumption}
                    </li>
                  ))}
                </ul>
              </details>
              <p className="mt-2 text-[10px] leading-relaxed text-ink/45">{result.notice}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
