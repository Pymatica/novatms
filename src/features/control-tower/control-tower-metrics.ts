// Métricas de torre de control — funciones puras, sin React.
// Filosofía: gestión por excepción + scoring proactivo de riesgo de SLA.

export type RiskLevel = "alto" | "medio" | "bajo";
export type OpsLevel = "normal" | "alerta" | "critico";

export interface RiskInput {
  status: string;       // estado del viaje
  progress: number;     // 0..100
  etaMinutes: number;   // minutos restantes estimados
  incidentCount: number;
}

// Riesgo de incumplimiento de SLA (0-100). Mayor valor = mayor riesgo.
// Combina: estado de retraso (señal más fuerte), ETA restante y carga de incidencias.
export function slaRiskScore(v: RiskInput): number {
  let score = 0;

  // 1. Estado retrasado: la señal más determinante (peso 50).
  if (v.status === "retrasado") score += 50;

  // 2. ETA restante: a mayor tiempo restante, mayor exposición a desvíos (peso hasta 30).
  //    Saturamos en 120 min — más allá el riesgo marginal se aplana.
  score += Math.min(30, (Math.max(0, v.etaMinutes) / 120) * 30);

  // 3. Incidencias activas: cada incidencia suma 10, hasta 20.
  score += Math.min(20, v.incidentCount * 10);

  return Math.round(Math.min(100, score));
}

export function riskLevel(score: number): RiskLevel {
  if (score >= 60) return "alto";
  if (score >= 30) return "medio";
  return "bajo";
}

export interface OpsSignals {
  delayedCount: number;
  criticalIncidents: number;
  highRiskCount: number;
  otifValue: number;
  otifTarget: number;
}

// Estado de salud operacional compuesto (semáforo de la torre).
export function operationalStatus(s: OpsSignals): { level: OpsLevel; reason: string } {
  if (s.criticalIncidents > 0) {
    return { level: "critico", reason: `${s.criticalIncidents} incidencia(s) crítica(s) activa(s)` };
  }
  if (s.delayedCount >= 3 || s.highRiskCount >= 3) {
    return { level: "critico", reason: `${Math.max(s.delayedCount, s.highRiskCount)} viajes en riesgo alto de SLA` };
  }
  if (s.delayedCount > 0 || s.highRiskCount > 0) {
    return { level: "alerta", reason: `${s.delayedCount} retrasado(s), ${s.highRiskCount} en riesgo` };
  }
  if (s.otifTarget > 0 && s.otifValue < s.otifTarget) {
    return { level: "alerta", reason: `OTIF ${s.otifValue}% bajo objetivo ${s.otifTarget}%` };
  }
  return { level: "normal", reason: "Operación dentro de parámetros" };
}

export interface FleetUtilization {
  total: number;
  enRuta: number;
  disponible: number;
  mantenimiento: number;
  utilizationPct: number;
}

export function fleetUtilization(vehicles: { status: string }[]): FleetUtilization {
  const total = vehicles.length;
  const enRuta = vehicles.filter((v) => v.status === "en_ruta").length;
  const disponible = vehicles.filter((v) => v.status === "disponible").length;
  const mantenimiento = vehicles.filter((v) => v.status === "mantenimiento").length;
  return {
    total, enRuta, disponible, mantenimiento,
    utilizationPct: total === 0 ? 0 : Math.round((enRuta / total) * 100),
  };
}

// Cumplimiento del plan de entregas del día (throughput vs planificado).
export function planAttainment(entregas: number, planificadas: number): number {
  if (planificadas === 0) return 0;
  return Math.round((entregas / planificadas) * 100);
}
