import type { Trip, TripEvent, TripEventType } from "@/mocks/types";

// ─── delay ────────────────────────────────────────────────────────────────────

export type DelayLevel = "normal" | "leve" | "crítico";

export function delayLevel(minutes: number): DelayLevel {
  if (minutes <= 0)   return "normal";
  if (minutes <= 30)  return "leve";
  return "crítico";
}

// ─── stop alert ───────────────────────────────────────────────────────────────

export type StopAlertLevel = "ok" | "alerta" | "crítico";

export function stopAlertLevel(stoppedMinutes: number | undefined, status: Trip["status"]): StopAlertLevel {
  if (status === "completado" || status === "programado") return "ok";
  if (!stoppedMinutes || stoppedMinutes <= 0) return "ok";
  if (stoppedMinutes >= 120) return "crítico";
  if (stoppedMinutes >= 45)  return "alerta";
  return "ok";
}

// ─── trip health score ────────────────────────────────────────────────────────

export function tripHealthScore(trip: Pick<Trip, "delayMinutes" | "stoppedSinceMinutes" | "incidentCount" | "status">): number {
  if (trip.status === "completado") return trip.incidentCount > 0 ? 75 : 100;
  let score = 100;
  const delay = trip.delayMinutes ?? 0;
  if (delay > 120) score -= 35;
  else if (delay > 30) score -= 20;
  else if (delay > 0)  score -= 8;
  const stopped = trip.stoppedSinceMinutes ?? 0;
  if (stopped >= 120) score -= 25;
  else if (stopped >= 45) score -= 12;
  score -= trip.incidentCount * 15;
  return Math.max(0, score);
}

// ─── ETA ──────────────────────────────────────────────────────────────────────

export function updatedEta(trip: Pick<Trip, "etaMinutes" | "delayMinutes">): number {
  return (trip.etaMinutes ?? 0) + (trip.delayMinutes ?? 0);
}

// ─── event helpers ────────────────────────────────────────────────────────────

export function lastStopDuration(events: TripEvent[]): number | null {
  const stops = events.filter((e) => e.type === "parada");
  const resumes = events.filter((e) => e.type === "reanudacion");
  if (stops.length === 0) return null;
  const lastStop = stops[stops.length - 1];
  const resumeAfter = resumes.find((r) => r.timestamp > lastStop.timestamp);
  if (!resumeAfter) return null; // still stopped
  return Math.floor((new Date(resumeAfter.timestamp).getTime() - new Date(lastStop.timestamp).getTime()) / 60_000);
}

export function eventLabel(type: TripEventType): string {
  const labels: Record<TripEventType, string> = {
    salida_origen:     "Salida desde origen",
    parada:            "Parada",
    reanudacion:       "Reanudación",
    llegada_destino:   "Llegada a destino",
    retraso_detectado: "Retraso detectado",
    incidente:         "Incidente reportado",
    nota_operador:     "Nota del operador",
  };
  return labels[type] ?? type;
}

export function eventIcon(type: TripEventType): string {
  const icons: Record<TripEventType, string> = {
    salida_origen:     "🚛",
    parada:            "⏸",
    reanudacion:       "▶",
    llegada_destino:   "🏁",
    retraso_detectado: "⚠️",
    incidente:         "🚨",
    nota_operador:     "📝",
  };
  return icons[type] ?? "•";
}

// ─── metadata ─────────────────────────────────────────────────────────────────

export const DELAY_META: Record<DelayLevel, { label: string; color: string; bg: string; rowBg: string }> = {
  normal:  { label: "En tiempo",  color: "text-green-700",  bg: "bg-green-50",  rowBg: ""                },
  leve:    { label: "Leve",       color: "text-amber-700",  bg: "bg-amber-50",  rowBg: "bg-amber-50/30"  },
  crítico: { label: "Crítico",    color: "text-red-700",    bg: "bg-red-50",    rowBg: "bg-red-50/30"    },
};

export const STOP_META: Record<StopAlertLevel, { label: string; color: string; bg: string }> = {
  ok:      { label: "En movimiento", color: "text-green-700", bg: "bg-green-50"  },
  alerta:  { label: "Parado",        color: "text-amber-700", bg: "bg-amber-50"  },
  crítico: { label: "Sin mover +2h", color: "text-red-700",   bg: "bg-red-50"    },
};
