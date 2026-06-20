import type { PodDocument, PodStatus } from "@/mocks/types";

// ─── completeness (0-100) ─────────────────────────────────────────────────────

export function podCompleteness(pod: PodDocument): number {
  let score = 0;
  if (pod.receiverName)      score += 25;
  if (pod.signatureDataUrl)  score += 30;
  if (pod.photoUrls.length)  score += 25;
  if (pod.deliveredAt)       score += 20;
  return score;
}

// ─── unit fill rate ───────────────────────────────────────────────────────────

export function unitFillRate(pod: PodDocument): number {
  if (pod.unitsOrdered === 0) return 100;
  return Math.round((pod.unitsDelivered / pod.unitsOrdered) * 100);
}

// ─── collection-level aggregates ─────────────────────────────────────────────

export function podConformityRate(pods: PodDocument[]): number {
  if (pods.length === 0) return 0;
  const ok = pods.filter((p) => p.status === "conforme" || p.status === "parcial").length;
  return Math.round((ok / pods.length) * 100);
}

export function podPendingCount(pods: PodDocument[]): number {
  return pods.filter((p) => p.status === "pendiente").length;
}

// ─── metadata ─────────────────────────────────────────────────────────────────

export const STATUS_META: Record<PodStatus, { label: string; color: string; bg: string; border: string }> = {
  pendiente: { label: "Pendiente",  color: "text-slate-600",  bg: "bg-slate-50 dark:bg-slate-900/50",   border: "border-slate-200 dark:border-slate-700"  },
  conforme:  { label: "Conforme",   color: "text-green-700",  bg: "bg-green-50 dark:bg-green-950/40",   border: "border-green-200 dark:border-green-800"  },
  parcial:   { label: "Parcial",    color: "text-amber-700",  bg: "bg-amber-50 dark:bg-amber-950/40",   border: "border-amber-200 dark:border-amber-800"  },
  rechazada: { label: "Rechazada",  color: "text-red-700",    bg: "bg-red-50 dark:bg-red-950/40",       border: "border-red-200 dark:border-red-800"      },
};

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
