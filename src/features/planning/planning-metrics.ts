import type { Vehicle, Order, Trip } from "@/mocks/types";

// ─── tipos ───────────────────────────────────────────────────────────────────

export type FitLevel = "apto" | "advertencia" | "no_apto";

export interface FitAssessment {
  score: number;       // 0–100
  level: FitLevel;
  weightPct: number;   // % capacidad en peso
  volumePct: number;   // % capacidad en volumen
  issues: string[];    // bloqueantes
  warnings: string[];  // no bloqueantes
}

export interface ConsolidationGroup {
  corridor: string;           // "Santiago → Concepción"
  originCity: string;
  destinationCity: string;
  orders: Order[];
  totalWeightKg: number;
  totalVolumeM3: number;
  savingsPotential: "alta" | "media" | "baja";
}

// ─── capacidad de volumen derivada ────────────────────────────────────────────
// Sin campo volumeCapacityM3 en Vehicle, derivamos: 1 000 kg ≈ 2.8 m³ carga general

export function derivedVolumeCapacityM3(vehicle: Vehicle): number {
  return Math.round(vehicle.capacityKg / 1000 * 2.8);
}

// ─── refrigeración inferida desde descripción de carga ───────────────────────

const COLD_KEYWORDS = ["refriger", "frío", "congelad", "lácteo", "farmac", "médico", "vacuna", "pereceder"];

export function requiresColdChain(cargo: Order["cargo"]): boolean {
  const desc = cargo.description.toLowerCase();
  return COLD_KEYWORDS.some((kw) => desc.includes(kw));
}

export function isColdChainVehicle(vehicle: Vehicle): boolean {
  return vehicle.type.toLowerCase().includes("refriger") || vehicle.type.toLowerCase().includes("frío");
}

// ─── fit assessment ───────────────────────────────────────────────────────────

export function vehicleFitForOrders(vehicle: Vehicle, orders: Order[]): FitAssessment {
  if (orders.length === 0) {
    return { score: 100, level: "apto", weightPct: 0, volumePct: 0, issues: [], warnings: [] };
  }

  const totalWeightKg = orders.reduce((s, o) => s + o.cargo.weightKg, 0);
  const totalVolumeM3 = orders.reduce((s, o) => s + o.cargo.volumeM3, 0);
  const volumeCapacityM3 = derivedVolumeCapacityM3(vehicle);

  const weightPct = (totalWeightKg / vehicle.capacityKg) * 100;
  const volumePct = (totalVolumeM3 / volumeCapacityM3) * 100;

  const issues: string[] = [];
  const warnings: string[] = [];

  // Bloqueantes
  if (totalWeightKg > vehicle.capacityKg) {
    issues.push(`Sobrecarga: ${totalWeightKg.toLocaleString("es-CL")} kg > máx ${vehicle.capacityKg.toLocaleString("es-CL")} kg`);
  }
  if (totalVolumeM3 > volumeCapacityM3) {
    issues.push(`Volumen excedido: ${totalVolumeM3.toFixed(1)} m³ > máx ${volumeCapacityM3} m³ estimados`);
  }

  // Cadena de frío
  const needsCold = orders.some((o) => requiresColdChain(o.cargo));
  const hasCold = isColdChainVehicle(vehicle);
  if (needsCold && !hasCold) {
    issues.push("Carga requiere cadena de frío — vehículo no refrigerado");
  }

  // Advertencias (no bloqueantes)
  if (weightPct > 90 && totalWeightKg <= vehicle.capacityKg) {
    warnings.push(`Carga alta (${weightPct.toFixed(0)}%) — verificar estiba y distribución de ejes`);
  }
  if (weightPct < 30 && orders.length === 1) {
    warnings.push(`Fill rate bajo (${weightPct.toFixed(0)}%) — considera consolidar con otras órdenes`);
  }
  if (hasCold && !needsCold) {
    warnings.push("Vehículo refrigerado asignado a carga no perecedera — subóptimo");
  }

  // Score
  let score = 100;
  if (issues.length > 0) {
    score = 0;
  } else {
    if (weightPct > 90) score -= 15;
    else if (weightPct < 30) score -= 10;
    if (volumePct > 90) score -= 10;
    if (warnings.length > 0) score -= warnings.length * 5;
    // Bonus por fill rate óptimo (70–90%)
    if (weightPct >= 70 && weightPct <= 90) score = Math.min(100, score + 5);
  }

  const level: FitLevel = issues.length > 0 ? "no_apto"
    : warnings.length > 0 ? "advertencia"
    : "apto";

  return { score: Math.max(0, score), level, weightPct, volumePct, issues, warnings };
}

// ─── fill rate ────────────────────────────────────────────────────────────────

export function fillRate(weightKg: number, capacityKg: number): number {
  if (capacityKg === 0) return 0;
  return Math.min(100, Math.round((weightKg / capacityKg) * 100));
}

export function avgFillRate(entries: { weightKg: number; capacityKg: number }[]): number {
  if (entries.length === 0) return 0;
  const sum = entries.reduce((s, e) => s + fillRate(e.weightKg, e.capacityKg), 0);
  return Math.round(sum / entries.length);
}

export function tripFillRates(
  trips: Trip[],
  orderMap: Map<string, Order>,
  vehicleMap: Map<string, Vehicle>,
): { tripId: string; weightKg: number; capacityKg: number; pct: number }[] {
  return trips
    .filter((t) => t.status === "completado" || t.status === "en_curso" || t.status === "retrasado")
    .map((t) => {
      const order = orderMap.get(t.orderId);
      const vehicle = vehicleMap.get(t.vehicleId);
      const weightKg = order?.cargo.weightKg ?? 0;
      const capacityKg = vehicle?.capacityKg ?? 1;
      return { tripId: t.id, weightKg, capacityKg, pct: fillRate(weightKg, capacityKg) };
    });
}

// ─── consolidación ────────────────────────────────────────────────────────────

const MAX_CONSOLIDATION_KG = 28_000; // carga máxima típica de un tracto

export function consolidationCandidates(orders: Order[]): ConsolidationGroup[] {
  const byCorr = new Map<string, Order[]>();

  for (const o of orders) {
    const key = `${o.originCity}__${o.destinationCity}`;
    if (!byCorr.has(key)) byCorr.set(key, []);
    byCorr.get(key)!.push(o);
  }

  const groups: ConsolidationGroup[] = [];

  for (const [key, grpOrders] of byCorr) {
    if (grpOrders.length < 2) continue;
    const [originCity, destinationCity] = key.split("__");
    const totalWeightKg = grpOrders.reduce((s, o) => s + o.cargo.weightKg, 0);
    const totalVolumeM3 = grpOrders.reduce((s, o) => s + o.cargo.volumeM3, 0);

    // Sólo sugerir si cabe en un camión
    if (totalWeightKg > MAX_CONSOLIDATION_KG * 1.1) continue;

    const savingsPotential: ConsolidationGroup["savingsPotential"] =
      grpOrders.length >= 3 || totalWeightKg > 15_000 ? "alta"
      : totalWeightKg > 5_000 ? "media"
      : "baja";

    groups.push({
      corridor: `${originCity} → ${destinationCity}`,
      originCity,
      destinationCity,
      orders: grpOrders,
      totalWeightKg,
      totalVolumeM3,
      savingsPotential,
    });
  }

  // Alta potencial primero
  return groups.sort((a, b) => {
    const w = { alta: 2, media: 1, baja: 0 };
    return w[b.savingsPotential] - w[a.savingsPotential];
  });
}

// ─── metadata ────────────────────────────────────────────────────────────────

export const FIT_META: Record<FitLevel, { label: string; color: string; bg: string; border: string }> = {
  apto:        { label: "Apto",        color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/40",  border: "border-green-300 dark:border-green-700" },
  advertencia: { label: "Advertencia", color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/40",  border: "border-amber-300 dark:border-amber-700" },
  no_apto:     { label: "No apto",     color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/40",      border: "border-red-300 dark:border-red-700"     },
};

export const SAVINGS_META: Record<ConsolidationGroup["savingsPotential"], { label: string; color: string; bg: string }> = {
  alta:  { label: "Ahorro alto",  color: "text-green-700", bg: "bg-green-100 dark:bg-green-950/50"  },
  media: { label: "Ahorro medio", color: "text-amber-700", bg: "bg-amber-100 dark:bg-amber-950/50"  },
  baja:  { label: "Ahorro bajo",  color: "text-slate-600",  bg: "bg-slate-100 dark:bg-slate-800/50"  },
};
