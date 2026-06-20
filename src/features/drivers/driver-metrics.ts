// Métricas de gestión de conductores — funciones puras, sin React.
// Cubren las dimensiones reales: jornada/fatiga (horas de servicio), desempeño
// (OTIF/puntualidad), seguridad (tasa de incidencias) y un score compuesto.
// La lógica de cumplimiento documental se reutiliza desde vehicle-metrics.
export { documentStatus, DOC_META } from "../vehicles/vehicle-metrics";
export type { DocStatus } from "../vehicles/vehicle-metrics";

export type FatigueLevel = "normal" | "alerta" | "excedido";
export interface HoursServiceState {
  pct: number;        // % de la jornada semanal utilizada
  remaining: number;  // horas disponibles antes del tope
  level: FatigueLevel;
}

/**
 * Estado de jornada / fatiga según horas conducidas vs. tope legal semanal.
 * "excedido" si superó el tope; "alerta" si usó ≥85%; "normal" en otro caso.
 */
export function hoursServiceState(args: { hoursLast7Days: number; weeklyHoursLimit: number }): HoursServiceState {
  const limit = args.weeklyHoursLimit || 1;
  const pct = Math.round((args.hoursLast7Days / limit) * 100);
  const remaining = Math.max(0, args.weeklyHoursLimit - args.hoursLast7Days);
  const level: FatigueLevel = args.hoursLast7Days > args.weeklyHoursLimit ? "excedido" : pct >= 85 ? "alerta" : "normal";
  return { pct, remaining, level };
}

/** Porcentaje de viajes a tiempo: (completados - atrasados) / completados. */
export function onTimeRate(args: { completedTrips: number; delayedTrips: number }): number {
  if (args.completedTrips <= 0) return 0;
  return Math.round(((args.completedTrips - args.delayedTrips) / args.completedTrips) * 100);
}

/** Score de seguridad (0-100): parte de 100 y descuenta 15 por incidencia. */
export function safetyScore(args: { incidents: number }): number {
  return Math.max(0, 100 - args.incidents * 15);
}

export interface DriverScoreInput {
  rating: number;          // 0-5
  onTimeRate: number;      // 0-100
  safetyScore: number;     // 0-100
  complianceWorst: "vigente" | "por_vencer" | "vencido";
  fatigue: FatigueLevel;
}

/**
 * Score compuesto del conductor (0-100):
 *  40% evaluación (rating), 30% puntualidad, 30% seguridad,
 *  ajustado por cumplimiento documental y fatiga.
 */
export function driverScore(d: DriverScoreInput): number {
  let score = 0.4 * ((d.rating / 5) * 100) + 0.3 * d.onTimeRate + 0.3 * d.safetyScore;
  if (d.complianceWorst === "vencido") score -= 15;
  else if (d.complianceWorst === "por_vencer") score -= 5;
  if (d.fatigue === "excedido") score -= 15;
  else if (d.fatigue === "alerta") score -= 5;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export type ScoreLevel = "excelente" | "bueno" | "regular" | "deficiente";
export function scoreLevel(score: number): ScoreLevel {
  if (score >= 85) return "excelente";
  if (score >= 70) return "bueno";
  if (score >= 50) return "regular";
  return "deficiente";
}

export const SCORE_META: Record<ScoreLevel, { label: string; color: string; bg: string }> = {
  excelente:  { label: "Excelente",  color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30" },
  bueno:      { label: "Bueno",      color: "text-blue-700",  bg: "bg-blue-50 dark:bg-blue-950/30" },
  regular:    { label: "Regular",    color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30" },
  deficiente: { label: "Deficiente", color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/30" },
};

export const DRIVER_STATUS_META: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  disponible: { label: "Disponible", color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30", dot: "bg-green-500" },
  en_ruta:    { label: "En ruta",    color: "text-blue-700",  bg: "bg-blue-50 dark:bg-blue-950/30",   dot: "bg-blue-500" },
  descanso:   { label: "Descanso",   color: "text-slate-700", bg: "bg-slate-100 dark:bg-slate-800/40", dot: "bg-slate-400" },
};

export const FATIGUE_META: Record<FatigueLevel, { label: string; color: string; bg: string; bar: string }> = {
  normal:   { label: "Normal",   color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30", bar: "bg-green-500" },
  alerta:   { label: "Alerta",   color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30", bar: "bg-amber-400" },
  excedido: { label: "Excedido", color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/30",     bar: "bg-red-500" },
};
