// Métricas de gestión de flota — funciones puras, sin dependencias de React.
// Diseñadas como las usaría un ingeniero de flota: rendimiento tanque a tanque,
// costo por kilómetro (CPK), estado de mantenimiento por intervalo de km,
// cumplimiento documental y un score de salud compuesto del activo.

export interface FuelPoint { odometerKm: number; liters: number; }

/**
 * Rendimiento de combustible (km/L) por método tanque a tanque.
 * Distancia total recorrida = odómetro máximo - mínimo.
 * Litros = suma de todas las cargas EXCEPTO la primera (que sólo fija la línea base).
 * Requiere al menos 2 cargas; devuelve null si no hay datos suficientes.
 */
export function fuelEfficiency(loads: FuelPoint[]): number | null {
  if (loads.length < 2) return null;
  const sorted = [...loads].sort((a, b) => a.odometerKm - b.odometerKm);
  const distance = sorted[sorted.length - 1].odometerKm - sorted[0].odometerKm;
  if (distance <= 0) return null;
  const liters = sorted.slice(1).reduce((s, l) => s + l.liters, 0);
  if (liters <= 0) return null;
  return Math.round((distance / liters) * 100) / 100;
}

export interface CostInputs {
  fuelCost: number;
  maintenanceCost: number;
  tireCost: number;
  tollCost: number;
  distanceKm: number;
}

/** Costo por kilómetro (CPK): suma de costos operativos dividida por la distancia. */
export function costPerKm(c: CostInputs): number {
  if (c.distanceKm <= 0) return 0;
  const total = c.fuelCost + c.maintenanceCost + c.tireCost + c.tollCost;
  return Math.round(total / c.distanceKm);
}

/** Costo total operativo del periodo. */
export function operatingCost(c: Omit<CostInputs, "distanceKm">): number {
  return c.fuelCost + c.maintenanceCost + c.tireCost + c.tollCost;
}

export type MaintenanceUrgency = "ok" | "próximo" | "vencido";
export interface MaintenanceState {
  nextServiceKm: number;
  kmUntil: number;       // negativo si está vencido
  urgency: MaintenanceUrgency;
}

/**
 * Estado de mantenimiento según el odómetro actual y el intervalo de servicio.
 * "vencido" si ya se pasó el hito; "próximo" si faltan ≤10% del intervalo; "ok" si no.
 */
export function maintenanceState(args: { odometerKm: number; lastServiceKm: number; serviceIntervalKm: number }): MaintenanceState {
  const nextServiceKm = args.lastServiceKm + args.serviceIntervalKm;
  const kmUntil = nextServiceKm - args.odometerKm;
  const threshold = args.serviceIntervalKm * 0.1;
  const urgency: MaintenanceUrgency = kmUntil < 0 ? "vencido" : kmUntil <= threshold ? "próximo" : "ok";
  return { nextServiceKm, kmUntil, urgency };
}

export type DocStatus = "vigente" | "por_vencer" | "vencido";

/** Estado de un documento por su fecha de vencimiento. "por_vencer" si vence en ≤30 días. */
export function documentStatus(expiry: string, now: Date): { status: DocStatus; daysUntil: number } {
  const exp = new Date(expiry + (expiry.length === 10 ? "T00:00:00Z" : ""));
  const daysUntil = Math.floor((exp.getTime() - now.getTime()) / 86_400_000);
  const status: DocStatus = daysUntil < 0 ? "vencido" : daysUntil <= 30 ? "por_vencer" : "vigente";
  return { status, daysUntil };
}

export interface ComplianceInput {
  technicalReviewExpiry: string;
  circulationPermitExpiry: string;
  insuranceExpiry: string;
}
export interface ComplianceState {
  technical: { status: DocStatus; daysUntil: number };
  permit: { status: DocStatus; daysUntil: number };
  insurance: { status: DocStatus; daysUntil: number };
  overall: DocStatus;          // el peor de los tres
  expiredCount: number;
  expiringCount: number;
}

const DOC_RANK: Record<DocStatus, number> = { vigente: 0, por_vencer: 1, vencido: 2 };

/** Cumplimiento documental consolidado (revisión técnica, permiso, seguro). */
export function complianceState(v: ComplianceInput, now: Date): ComplianceState {
  const technical = documentStatus(v.technicalReviewExpiry, now);
  const permit = documentStatus(v.circulationPermitExpiry, now);
  const insurance = documentStatus(v.insuranceExpiry, now);
  const all = [technical, permit, insurance];
  const overall = all.reduce<DocStatus>((worst, d) => (DOC_RANK[d.status] > DOC_RANK[worst] ? d.status : worst), "vigente");
  return {
    technical, permit, insurance, overall,
    expiredCount: all.filter((d) => d.status === "vencido").length,
    expiringCount: all.filter((d) => d.status === "por_vencer").length,
  };
}

export type TireStatus = "ok" | "desgaste" | "cambiar";
const TIRE_RANK: Record<TireStatus, number> = { ok: 0, desgaste: 1, cambiar: 2 };

/** Peor estado de neumático de la flota del vehículo (criterio conservador). */
export function worstTireStatus(tires: { status: TireStatus }[]): TireStatus {
  return tires.reduce<TireStatus>((worst, t) => (TIRE_RANK[t.status] > TIRE_RANK[worst] ? t.status : worst), "ok");
}

export interface HealthInput {
  maintenance: MaintenanceUrgency;
  compliance: ComplianceState;
  tire: TireStatus;
  inWorkshop: boolean;
}

/**
 * Score de salud del activo (0-100). Parte de 100 y descuenta por riesgos:
 * mantenimiento, documentos vencidos/por vencer, neumáticos y estado de taller.
 */
export function healthScore(h: HealthInput): number {
  let score = 100;
  if (h.maintenance === "vencido") score -= 25;
  else if (h.maintenance === "próximo") score -= 10;
  score -= h.compliance.expiredCount * 20;
  score -= h.compliance.expiringCount * 8;
  if (h.tire === "cambiar") score -= 20;
  else if (h.tire === "desgaste") score -= 8;
  if (h.inWorkshop) score -= 15;
  return Math.max(0, Math.min(100, score));
}

export type HealthLevel = "óptimo" | "bueno" | "atención" | "crítico";
export function healthLevel(score: number): HealthLevel {
  if (score >= 85) return "óptimo";
  if (score >= 65) return "bueno";
  if (score >= 40) return "atención";
  return "crítico";
}

export const HEALTH_META: Record<HealthLevel, { label: string; color: string; bg: string }> = {
  "óptimo":   { label: "Óptimo",   color: "text-green-700",  bg: "bg-green-50 dark:bg-green-950/30" },
  "bueno":    { label: "Bueno",    color: "text-blue-700",   bg: "bg-blue-50 dark:bg-blue-950/30" },
  "atención": { label: "Atención", color: "text-amber-700",  bg: "bg-amber-50 dark:bg-amber-950/30" },
  "crítico":  { label: "Crítico",  color: "text-red-700",    bg: "bg-red-50 dark:bg-red-950/30" },
};

export const STATUS_META: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  disponible:    { label: "Disponible",    color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30", dot: "bg-green-500" },
  en_ruta:       { label: "En ruta",       color: "text-blue-700",  bg: "bg-blue-50 dark:bg-blue-950/30",   dot: "bg-blue-500" },
  mantenimiento: { label: "Mantenimiento", color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30", dot: "bg-amber-400" },
};

export const DOC_META: Record<DocStatus, { label: string; color: string; bg: string }> = {
  vigente:    { label: "Vigente",    color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30" },
  por_vencer: { label: "Por vencer", color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30" },
  vencido:    { label: "Vencido",    color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/30" },
};

export function fmtClp(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
}

export function fmtKm(n: number): string {
  return `${n.toLocaleString("es-CL")} km`;
}
