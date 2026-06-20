import type { Rate, RateCategory, RateValidity } from "@/mocks/types";

// ─── charge breakdown ────────────────────────────────────────────────────────

export interface ChargeBreakdown {
  base: number;
  perKm: number;
  freight: number;       // base + perKm before minimum
  minApplied: boolean;
  tollSurcharge: number;
  fuelSurcharge: number;
  total: number;
}

/** Effective $/km applying tier pricing when available */
export function effectivePricePerKm(rate: Rate, km: number): number {
  if (!rate.tiers || rate.tiers.length === 0) return rate.pricePerKm;
  const tier = rate.tiers.find((t) => km <= t.upToKm);
  return tier ? tier.pricePerKm : rate.tiers[rate.tiers.length - 1].pricePerKm;
}

export function chargeBreakdown(rate: Rate, km: number): ChargeBreakdown {
  const base   = rate.baseFee;
  const perKm  = effectivePricePerKm(rate, km) * km;
  const freight = Math.max(base + perKm, rate.minCharge);
  const minApplied = freight > base + perKm;
  const tollSurcharge = Math.round(freight * rate.tollSurchargePercentage / 100);
  const fuelSurcharge = Math.round(freight * rate.fuelSurchargePercentage / 100);
  return {
    base, perKm, freight, minApplied,
    tollSurcharge, fuelSurcharge,
    total: freight + tollSurcharge + fuelSurcharge,
  };
}

// ─── validity status ─────────────────────────────────────────────────────────

export function rateValidityStatus(rate: Pick<Rate, "validTo" | "active">, now: Date): RateValidity {
  if (!rate.active) return "vencida";
  const ms = new Date(rate.validTo).getTime() - now.getTime();
  const days = ms / 86_400_000;
  if (days < 0) return "vencida";
  if (days <= 30) return "por_vencer";
  return "vigente";
}

export function daysUntilExpiry(validTo: string, now: Date): number {
  return Math.floor((new Date(validTo).getTime() - now.getTime()) / 86_400_000);
}

// ─── price comparison helpers ─────────────────────────────────────────────────

export interface PriceRange {
  minPerKm: number;
  maxPerKm: number;
  avgPerKm: number;
}

export function priceRange(rates: Rate[]): PriceRange {
  if (rates.length === 0) return { minPerKm: 0, maxPerKm: 0, avgPerKm: 0 };
  const prices = rates.map((r) => r.pricePerKm);
  return {
    minPerKm: Math.min(...prices),
    maxPerKm: Math.max(...prices),
    avgPerKm: Math.round(prices.reduce((s, p) => s + p, 0) / prices.length),
  };
}

// ─── expected revenue for the standard lane distance ─────────────────────────

export function standardCharge(rate: Rate): ChargeBreakdown {
  return chargeBreakdown(rate, rate.distanceKm);
}

// ─── metadata ─────────────────────────────────────────────────────────────────

export const CATEGORY_META: Record<RateCategory, { label: string; color: string; bg: string }> = {
  regional:       { label: "Regional",       color: "text-blue-700",   bg: "bg-blue-50"   },
  nacional:       { label: "Nacional",        color: "text-violet-700", bg: "bg-violet-50" },
  internacional:  { label: "Internacional",   color: "text-orange-700", bg: "bg-orange-50" },
};

export const VALIDITY_META: Record<RateValidity, { label: string; color: string; bg: string }> = {
  vigente:     { label: "Vigente",      color: "text-green-700",  bg: "bg-green-50"  },
  por_vencer:  { label: "Por vencer",   color: "text-amber-700",  bg: "bg-amber-50"  },
  vencida:     { label: "Vencida",      color: "text-red-700",    bg: "bg-red-50"    },
};

export const VEHICLE_TYPE_META: Record<string, { icon: string }> = {
  "Camión":      { icon: "🚛" },
  "Tracto":      { icon: "🚜" },
  "Refrigerado": { icon: "❄️" },
};

// ─── formatters ───────────────────────────────────────────────────────────────

export const fmtClp = (n: number) => `$${Math.round(n).toLocaleString("es-CL")}`;
export const fmtKm  = (n: number) => `${n.toLocaleString("es-CL")} km`;
