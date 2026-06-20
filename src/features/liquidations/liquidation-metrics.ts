import type { TripLiquidation, TripExpense, LiquidationStatus, ExpenseCategory } from "@/mocks/types";

// ─── varianza ─────────────────────────────────────────────────────────────────

export type VarianceLevel = "ok" | "alerta" | "crítico";

export function varianceLevel(variancePct: number): VarianceLevel {
  const abs = Math.abs(variancePct);
  if (abs <= 10) return "ok";
  if (abs <= 25) return "alerta";
  return "crítico";
}

export function costVariance(
  planned: number,
  real: number,
): { variance: number; variancePct: number; level: VarianceLevel } {
  const variance = real - planned;
  const variancePct = planned > 0 ? (variance / planned) * 100 : 0;
  return { variance, variancePct, level: varianceLevel(variancePct) };
}

// ─── margen ───────────────────────────────────────────────────────────────────

export type MarginLevel = "excelente" | "aceptable" | "bajo" | "negativo";

export function marginLevel(pct: number): MarginLevel {
  if (pct >= 20) return "excelente";
  if (pct >= 8)  return "aceptable";
  if (pct >= 0)  return "bajo";
  return "negativo";
}

export function computeMargin(
  revenue: number,
  realCost: number,
): { margin: number; marginPct: number; level: MarginLevel } {
  const margin = revenue - realCost;
  const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0;
  return { margin, marginPct, level: marginLevel(marginPct) };
}

// ─── resumen de gastos por categoría ──────────────────────────────────────────

export interface ExpenseSummaryEntry {
  category: ExpenseCategory;
  total: number;
  count: number;
  pct: number;   // % sobre total
}

export function expenseSummary(expenses: TripExpense[]): ExpenseSummaryEntry[] {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = new Map<ExpenseCategory, { total: number; count: number }>();

  for (const e of expenses) {
    const cur = byCategory.get(e.category) ?? { total: 0, count: 0 };
    byCategory.set(e.category, { total: cur.total + e.amount, count: cur.count + 1 });
  }

  return [...byCategory.entries()]
    .map(([category, { total: catTotal, count }]) => ({
      category,
      total: catTotal,
      count,
      pct: total > 0 ? (catTotal / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

// ─── agregados de colección ───────────────────────────────────────────────────

export function avgVariancePct(liquidations: TripLiquidation[]): number {
  if (liquidations.length === 0) return 0;
  const sum = liquidations.reduce((s, l) => s + l.variancePct, 0);
  return sum / liquidations.length;
}

export function avgMarginPct(liquidations: TripLiquidation[]): number {
  if (liquidations.length === 0) return 0;
  const sum = liquidations.reduce((s, l) => s + l.marginPct, 0);
  return sum / liquidations.length;
}

export function pendingApprovalCount(liquidations: TripLiquidation[]): number {
  return liquidations.filter((l) => l.status === "enviada").length;
}

export function totalRevenue(liquidations: TripLiquidation[]): number {
  return liquidations.reduce((s, l) => s + l.revenue, 0);
}

export function totalRealCost(liquidations: TripLiquidation[]): number {
  return liquidations.reduce((s, l) => s + l.realCost, 0);
}

// ─── metadata ─────────────────────────────────────────────────────────────────

export const LIQUIDATION_STATUS_META: Record<LiquidationStatus, { label: string; color: string; bg: string; border: string }> = {
  borrador:  { label: "Borrador",  color: "text-slate-600",  bg: "bg-slate-50 dark:bg-slate-900/50",   border: "border-slate-200 dark:border-slate-700"  },
  enviada:   { label: "Enviada",   color: "text-blue-700",   bg: "bg-blue-50 dark:bg-blue-950/40",     border: "border-blue-200 dark:border-blue-800"    },
  aprobada:  { label: "Aprobada",  color: "text-green-700",  bg: "bg-green-50 dark:bg-green-950/40",   border: "border-green-200 dark:border-green-800"  },
  rechazada: { label: "Rechazada", color: "text-red-700",    bg: "bg-red-50 dark:bg-red-950/40",       border: "border-red-200 dark:border-red-800"      },
};

export const VARIANCE_META: Record<VarianceLevel, { label: string; color: string; bg: string }> = {
  ok:      { label: "Normal",   color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/40"  },
  alerta:  { label: "Alerta",   color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/40"  },
  crítico: { label: "Crítico",  color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/40"      },
};

export const MARGIN_META: Record<MarginLevel, { label: string; color: string }> = {
  excelente: { label: "Excelente", color: "text-green-700"  },
  aceptable: { label: "Aceptable", color: "text-blue-700"   },
  bajo:      { label: "Bajo",      color: "text-amber-700"  },
  negativo:  { label: "Negativo",  color: "text-red-700"    },
};

export const EXPENSE_CATEGORY_META: Record<ExpenseCategory, { label: string; icon: string; color: string }> = {
  combustible: { label: "Combustible", icon: "⛽", color: "text-orange-600" },
  peajes:      { label: "Peajes",      icon: "🛣",  color: "text-blue-600"   },
  viáticos:    { label: "Viáticos",    icon: "🏨",  color: "text-purple-600" },
  reparación:  { label: "Reparación",  icon: "🔧",  color: "text-red-600"    },
  otro:        { label: "Otro",        icon: "📦",  color: "text-slate-600"  },
};

export const fmtClp = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1000).toFixed(0)}K`;

export const fmtClpFull = (n: number) =>
  n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

export const fmtPct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
