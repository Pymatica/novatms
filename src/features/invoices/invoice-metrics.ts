import type { Invoice, InvoiceStatus, AgingBucket } from "@/mocks/types";

// ─── aging ────────────────────────────────────────────────────────────────────

export function daysOverdue(invoice: Pick<Invoice, "dueDate" | "status">, now: Date): number {
  if (invoice.status !== "vencida") return 0;
  return Math.max(0, Math.floor((now.getTime() - new Date(invoice.dueDate).getTime()) / 86_400_000));
}

export function daysUntilDue(invoice: Pick<Invoice, "dueDate">, now: Date): number {
  return Math.floor((new Date(invoice.dueDate).getTime() - now.getTime()) / 86_400_000);
}

export function agingBucket(days: number): AgingBucket {
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "+90";
}

// ─── portfolio metrics ────────────────────────────────────────────────────────

export interface AgingEntry {
  bucket: AgingBucket;
  count: number;
  amount: number;
}

export function agingReport(invoices: Invoice[], now: Date): AgingEntry[] {
  const buckets: Record<AgingBucket, AgingEntry> = {
    "0-30":  { bucket: "0-30",  count: 0, amount: 0 },
    "31-60": { bucket: "31-60", count: 0, amount: 0 },
    "61-90": { bucket: "61-90", count: 0, amount: 0 },
    "+90":   { bucket: "+90",   count: 0, amount: 0 },
  };
  for (const inv of invoices.filter((i) => i.status === "vencida")) {
    const days = daysOverdue(inv, now);
    const b = agingBucket(days);
    buckets[b].count++;
    buckets[b].amount += inv.total;
  }
  return Object.values(buckets);
}

/** Days Sales Outstanding — promedio de días hasta cobro de facturas pagadas */
export function dso(invoices: Invoice[]): number {
  const paid = invoices.filter((i) => i.status === "pagada" && i.paidAt);
  if (paid.length === 0) return 0;
  const totalDays = paid.reduce((s, inv) => {
    const days = Math.max(0, Math.floor((new Date(inv.paidAt!).getTime() - new Date(inv.issuedAt).getTime()) / 86_400_000));
    return s + days;
  }, 0);
  return Math.round(totalDays / paid.length);
}

export function collectionRate(invoices: Invoice[]): number {
  if (invoices.length === 0) return 0;
  const paid = invoices.filter((i) => i.status === "pagada").length;
  return Math.round((paid / invoices.length) * 100);
}

// ─── metadata ─────────────────────────────────────────────────────────────────

export const STATUS_META: Record<InvoiceStatus, { label: string; color: string; bg: string; dot: string }> = {
  borrador: { label: "Borrador", color: "text-muted-foreground",  bg: "bg-muted",      dot: "bg-gray-400"    },
  emitida:  { label: "Emitida",  color: "text-blue-700",          bg: "bg-blue-50",    dot: "bg-blue-500"    },
  enviada:  { label: "Enviada",  color: "text-amber-700",         bg: "bg-amber-50",   dot: "bg-amber-500"   },
  pagada:   { label: "Pagada",   color: "text-green-700",         bg: "bg-green-50",   dot: "bg-green-500"   },
  vencida:  { label: "Vencida",  color: "text-red-700",           bg: "bg-red-50",     dot: "bg-red-500"     },
  anulada:  { label: "Anulada",  color: "text-muted-foreground",  bg: "bg-muted",      dot: "bg-gray-400"    },
};

export const AGING_META: Record<AgingBucket, { label: string; color: string; bg: string }> = {
  "0-30":  { label: "0–30 días",  color: "text-amber-600", bg: "bg-amber-50"  },
  "31-60": { label: "31–60 días", color: "text-orange-600", bg: "bg-orange-50" },
  "61-90": { label: "61–90 días", color: "text-red-600",   bg: "bg-red-50"    },
  "+90":   { label: "+90 días",   color: "text-red-800",   bg: "bg-red-100"   },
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

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
