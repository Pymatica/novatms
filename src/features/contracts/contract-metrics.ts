import type { Contract, ContractStatus } from "@/mocks/types";

// ─── validity ────────────────────────────────────────────────────────────────

export function contractValidityStatus(c: Pick<Contract, "endDate" | "status">, now: Date): ContractStatus {
  if (c.status === "borrador") return "borrador";
  const days = daysUntilExpiry(c.endDate, now);
  if (days < 0) return "vencido";
  if (days <= 45) return "por_vencer";
  return "vigente";
}

export function daysUntilExpiry(endDate: string, now: Date): number {
  return Math.floor((new Date(endDate).getTime() - now.getTime()) / 86_400_000);
}

// ─── SLA compliance ──────────────────────────────────────────────────────────

export type SlaStatus = "cumplido" | "en_riesgo" | "incumplido";

export function slaStatus(target: number, actual: number): SlaStatus {
  if (actual >= target) return "cumplido";
  if (actual >= target - 5) return "en_riesgo";
  return "incumplido";
}

export function estimatedPenalty(args: {
  totalBilled: number;
  penaltyPercentage: number;
  delayedCount: number;
  completedCount: number;
}): number {
  if (args.completedCount === 0) return 0;
  const delayRate = args.delayedCount / args.completedCount;
  return Math.round(args.totalBilled * delayRate * (args.penaltyPercentage / 100));
}

// ─── monthly burn ────────────────────────────────────────────────────────────

export function monthlyBurnRate(annualValue: number): number {
  return Math.round(annualValue / 12);
}

export function capUtilization(totalBilled: number, monthlyCap: number): number {
  if (monthlyCap <= 0) return 0;
  return Math.min(Math.round((totalBilled / monthlyCap) * 100), 999);
}

// ─── metadata ────────────────────────────────────────────────────────────────

export const STATUS_META: Record<ContractStatus, { label: string; color: string; bg: string; dot: string }> = {
  vigente:    { label: "Vigente",    color: "text-green-700",  bg: "bg-green-50",  dot: "bg-green-500"  },
  por_vencer: { label: "Por vencer", color: "text-amber-700",  bg: "bg-amber-50",  dot: "bg-amber-500"  },
  vencido:    { label: "Vencido",    color: "text-red-700",    bg: "bg-red-50",    dot: "bg-red-500"    },
  borrador:   { label: "Borrador",   color: "text-slate-600",  bg: "bg-slate-100", dot: "bg-slate-400"  },
};

export const PARTY_TYPE_META: Record<string, { label: string; color: string; bg: string }> = {
  cliente:       { label: "Cliente",       color: "text-blue-700",   bg: "bg-blue-50"   },
  transportista: { label: "Transportista", color: "text-violet-700", bg: "bg-violet-50" },
};

export const SLA_META: Record<SlaStatus, { label: string; color: string; bg: string }> = {
  cumplido:    { label: "Cumplido",   color: "text-green-700", bg: "bg-green-50"  },
  en_riesgo:   { label: "En riesgo",  color: "text-amber-700", bg: "bg-amber-50"  },
  incumplido:  { label: "Incumplido", color: "text-red-700",   bg: "bg-red-50"    },
};

// ─── formatters ───────────────────────────────────────────────────────────────

export const fmtClp = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

export const fmtClpShort = (n: number): string => {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000)     return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)         return `$${(n / 1_000).toFixed(0)}K`;
  return fmtClp(n);
};
