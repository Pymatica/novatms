// Lógica pura para métricas y salud de cliente — sin dependencias React.
// Principio: el health score mide riesgo financiero + actividad operacional.

export type HealthLevel = "excelente" | "bueno" | "alerta" | "critico";

export interface CustomerStats {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  revenueTotal: number;       // facturación total (CLP)
  invoicesPaid: number;
  invoicesPending: number;
  invoicesOverdue: number;
  overdueAmount: number;      // CLP vencido sin pagar
  outstandingAmount: number;  // CLP por cobrar (pendiente + vencido)
}

export interface HealthInput {
  invoicesOverdue: number;
  overdueAmount: number;
  outstandingAmount: number;
  creditLimit: number;
  activeOrders: number;
  totalOrders: number;
}

// Health score 0–100.
// Penaliza fuertemente facturas vencidas y alta exposición de crédito.
export function customerHealthScore(h: HealthInput): number {
  let score = 70; // base

  // 1. Comportamiento de pago (hasta -40 / +15)
  if (h.invoicesOverdue === 0) {
    score += 15;
  } else {
    score -= Math.min(40, h.invoicesOverdue * 20);
  }

  // 2. Utilización del límite de crédito (hasta -15)
  if (h.creditLimit > 0) {
    const util = h.outstandingAmount / h.creditLimit;
    if (util > 0.9) score -= 15;
    else if (util > 0.7) score -= 8;
    else if (util > 0.5) score -= 3;
  }

  // 3. Actividad (hasta +10)
  if (h.activeOrders > 0) score += 5;
  if (h.totalOrders >= 10) score += 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function healthLevel(score: number): HealthLevel {
  if (score >= 85) return "excelente";
  if (score >= 65) return "bueno";
  if (score >= 40) return "alerta";
  return "critico";
}

export const HEALTH_META: Record<HealthLevel, { label: string; color: string; bg: string; ring: string }> = {
  excelente: { label: "Excelente", color: "text-green-600",  bg: "bg-green-100 dark:bg-green-950/50",  ring: "ring-green-500"  },
  bueno:     { label: "Bueno",     color: "text-blue-600",   bg: "bg-blue-100 dark:bg-blue-950/50",    ring: "ring-blue-400"   },
  alerta:    { label: "En alerta", color: "text-amber-600",  bg: "bg-amber-100 dark:bg-amber-950/50",  ring: "ring-amber-400"  },
  critico:   { label: "Crítico",   color: "text-red-600",    bg: "bg-red-100 dark:bg-red-950/50",      ring: "ring-red-500"    },
};

export const SEGMENT_META: Record<string, { label: string; color: string; bg: string }> = {
  "estratégico": { label: "Estratégico", color: "text-violet-700", bg: "bg-violet-100 dark:bg-violet-950/50" },
  "recurrente":  { label: "Recurrente",  color: "text-blue-700",   bg: "bg-blue-100 dark:bg-blue-950/50"    },
  "ocasional":   { label: "Ocasional",   color: "text-slate-600",  bg: "bg-slate-100 dark:bg-slate-800"     },
};

export function fmtClp(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

export function creditUtilizationPct(outstanding: number, limit: number): number {
  if (limit === 0) return 0;
  return Math.min(100, Math.round((outstanding / limit) * 100));
}
