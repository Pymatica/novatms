import type { Trip, Order, Vehicle, TripLiquidation, Invoice } from "@/mocks/types";

// ─── tipos de salida ──────────────────────────────────────────────────────────

export interface CorridorCptkm {
  corridor: string;
  originCity: string;
  destinationCity: string;
  cptkm: number;          // CLP / (tonne × km)
  tripCount: number;
  avgDistanceKm: number;
  avgWeightTonne: number;
  totalCost: number;
}

export interface CorridorOtif {
  corridor: string;
  originCity: string;
  destinationCity: string;
  otifPct: number;        // on-time AND in-full
  onTimePct: number;
  inFullPct: number;      // aproximado: entregado sin incidentes
  tripCount: number;
  delayedCount: number;
}

export interface FleetSegmentStats {
  segment: "propia" | "subcontratada";
  tripCount: number;
  avgCpk: number;         // CLP / km
  avgFillRatePct: number;
  avgMarginPct: number;
  onTimeRatePct: number;
  totalRevenue: number;
  totalRealCost: number;
}

export interface MonthlyFinancial {
  month: string;          // "2026-01"
  label: string;          // "Ene 26"
  revenue: number;
  cost: number;
  margin: number;
  marginPct: number;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

export function corridor(originCity: string, destinationCity: string): string {
  return `${originCity} → ${destinationCity}`;
}

// Primeros 3 carriers del sistema = flota propia (por índice de carrierId)
// carrierId: "car1", "car2", "car3" = propia; resto = subcontratada
export function isOwnFleet(trip: Trip): boolean {
  if (!trip.carrierId) return true;
  const num = parseInt(trip.carrierId.replace(/\D/g, ""), 10);
  return num <= 3;
}

function monthLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("es-CL", { month: "short", year: "2-digit" });
}

function monthKey(iso: string): string {
  return iso.slice(0, 7); // "2026-06"
}

// ─── costo por tonne-km ───────────────────────────────────────────────────────

export function corridorCptkm(
  trips: Trip[],
  orderMap: Map<string, Order>,
  liquidationMap: Map<string, TripLiquidation>,
): CorridorCptkm[] {
  const byCorr = new Map<string, { cost: number; tkm: number; km: number; wt: number; count: number }>();

  for (const t of trips) {
    if (t.status !== "completado") continue;
    const order = orderMap.get(t.orderId);
    if (!order) continue;

    const liq = liquidationMap.get(t.id);
    const cost = liq?.realCost ?? order.cost.total;
    const weightTonne = order.cargo.weightKg / 1000;
    const tkm = weightTonne * t.distanceKm;
    if (tkm === 0) continue;

    const key = corridor(order.originCity, order.destinationCity);
    const cur = byCorr.get(key) ?? { cost: 0, tkm: 0, km: 0, wt: 0, count: 0 };
    byCorr.set(key, {
      cost:  cur.cost  + cost,
      tkm:   cur.tkm   + tkm,
      km:    cur.km    + t.distanceKm,
      wt:    cur.wt    + weightTonne,
      count: cur.count + 1,
    });
  }

  return [...byCorr.entries()]
    .map(([key, v]) => {
      const [originCity, destinationCity] = key.split(" → ");
      return {
        corridor: key,
        originCity,
        destinationCity,
        cptkm: v.tkm > 0 ? Math.round(v.cost / v.tkm) : 0,
        tripCount: v.count,
        avgDistanceKm: Math.round(v.km / v.count),
        avgWeightTonne: parseFloat((v.wt / v.count).toFixed(1)),
        totalCost: v.cost,
      };
    })
    .filter((c) => c.tripCount >= 1)
    .sort((a, b) => b.cptkm - a.cptkm);
}

// ─── OTIF por corredor ────────────────────────────────────────────────────────

export function corridorOtif(
  trips: Trip[],
  orderMap: Map<string, Order>,
): CorridorOtif[] {
  const byCorr = new Map<string, { total: number; onTime: number; inFull: number; delayed: number }>();

  for (const t of trips) {
    if (t.status === "programado") continue;
    const order = orderMap.get(t.orderId);
    if (!order) continue;

    const key = corridor(order.originCity, order.destinationCity);
    const cur = byCorr.get(key) ?? { total: 0, onTime: 0, inFull: 0, delayed: 0 };

    const onTime = t.status === "completado" && (t.delayMinutes ?? 0) === 0;
    const inFull = t.incidentCount === 0 && t.status === "completado";
    const delayed = t.status === "retrasado" || (t.delayMinutes ?? 0) > 0;

    byCorr.set(key, {
      total:   cur.total   + 1,
      onTime:  cur.onTime  + (onTime ? 1 : 0),
      inFull:  cur.inFull  + (inFull ? 1 : 0),
      delayed: cur.delayed + (delayed ? 1 : 0),
    });
  }

  return [...byCorr.entries()]
    .map(([key, v]) => {
      const [originCity, destinationCity] = key.split(" → ");
      const onTimePct  = v.total > 0 ? (v.onTime / v.total) * 100 : 0;
      const inFullPct  = v.total > 0 ? (v.inFull / v.total) * 100 : 0;
      return {
        corridor: key, originCity, destinationCity,
        otifPct:     Math.round((Math.min(onTimePct, inFullPct))),
        onTimePct:   Math.round(onTimePct),
        inFullPct:   Math.round(inFullPct),
        tripCount:   v.total,
        delayedCount: v.delayed,
      };
    })
    .filter((c) => c.tripCount >= 2)
    .sort((a, b) => a.otifPct - b.otifPct);  // peores primero
}

// ─── flota propia vs. subcontratada ──────────────────────────────────────────

export function fleetComparison(
  trips: Trip[],
  orderMap: Map<string, Order>,
  vehicleMap: Map<string, Vehicle>,
  liquidationMap: Map<string, TripLiquidation>,
): FleetSegmentStats[] {
  const segs = new Map<"propia" | "subcontratada", {
    count: number; revenue: number; cost: number; margin: number;
    km: number; fillPct: number; onTime: number;
  }>();

  for (const t of trips) {
    if (t.status === "programado") continue;
    const order = orderMap.get(t.orderId);
    const vehicle = vehicleMap.get(t.vehicleId);
    const liq = liquidationMap.get(t.id);

    const seg: "propia" | "subcontratada" = isOwnFleet(t) ? "propia" : "subcontratada";
    const cur = segs.get(seg) ?? { count: 0, revenue: 0, cost: 0, margin: 0, km: 0, fillPct: 0, onTime: 0 };

    const cost    = liq?.realCost   ?? order?.cost.total ?? 0;
    const revenue = liq?.revenue    ?? order?.cost.freight ?? 0;
    const fillPct = vehicle && order ? Math.min(100, (order.cargo.weightKg / vehicle.capacityKg) * 100) : 50;
    const onTime  = t.status === "completado" && (t.delayMinutes ?? 0) === 0 ? 1 : 0;

    segs.set(seg, {
      count:   cur.count   + 1,
      revenue: cur.revenue + revenue,
      cost:    cur.cost    + cost,
      margin:  cur.margin  + (revenue - cost),
      km:      cur.km      + t.distanceKm,
      fillPct: cur.fillPct + fillPct,
      onTime:  cur.onTime  + onTime,
    });
  }

  return [...segs.entries()].map(([segment, v]) => ({
    segment,
    tripCount:       v.count,
    avgCpk:          v.km > 0 ? Math.round(v.cost / v.km) : 0,
    avgFillRatePct:  v.count > 0 ? Math.round(v.fillPct / v.count) : 0,
    avgMarginPct:    v.revenue > 0 ? parseFloat(((v.margin / v.revenue) * 100).toFixed(1)) : 0,
    onTimeRatePct:   v.count > 0 ? Math.round((v.onTime / v.count) * 100) : 0,
    totalRevenue:    v.revenue,
    totalRealCost:   v.cost,
  }));
}

// ─── financiero mensual ───────────────────────────────────────────────────────

export function monthlyFinancial(
  invoices: Invoice[],
  liquidations: TripLiquidation[],
): MonthlyFinancial[] {
  const byMonth = new Map<string, { revenue: number; cost: number }>();

  for (const inv of invoices) {
    const key = monthKey(inv.issuedAt);
    const cur = byMonth.get(key) ?? { revenue: 0, cost: 0 };
    byMonth.set(key, { ...cur, revenue: cur.revenue + inv.total });
  }

  for (const liq of liquidations) {
    if (liq.status !== "aprobada") continue;
    const key = monthKey(liq.createdAt);
    const cur = byMonth.get(key) ?? { revenue: 0, cost: 0 };
    byMonth.set(key, { ...cur, cost: cur.cost + liq.realCost });
  }

  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => {
      const margin = v.revenue - v.cost;
      return {
        month:     key,
        label:     monthLabel(key + "-01"),
        revenue:   Math.round(v.revenue / 1_000_000 * 10) / 10,   // MM$
        cost:      Math.round(v.cost    / 1_000_000 * 10) / 10,
        margin:    Math.round(margin    / 1_000_000 * 10) / 10,
        marginPct: v.revenue > 0 ? parseFloat(((margin / v.revenue) * 100).toFixed(1)) : 0,
      };
    });
}

// ─── summary KPIs ────────────────────────────────────────────────────────────

export function globalOtif(trips: Trip[]): number {
  const active = trips.filter((t) => t.status === "completado" || t.status === "retrasado");
  if (active.length === 0) return 0;
  const onTime = active.filter((t) => t.status === "completado" && (t.delayMinutes ?? 0) === 0).length;
  return Math.round((onTime / active.length) * 100);
}

export function avgCptkmAll(entries: CorridorCptkm[]): number {
  if (entries.length === 0) return 0;
  const total = entries.reduce((s, c) => s + c.cptkm * c.tripCount, 0);
  const trips = entries.reduce((s, c) => s + c.tripCount, 0);
  return trips > 0 ? Math.round(total / trips) : 0;
}

// ─── formato ─────────────────────────────────────────────────────────────────

export const fmtClp = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `$${(n / 1000).toFixed(0)}K` : `$${n}`;

export const fmtCptkm = (n: number) =>
  `$${n.toLocaleString("es-CL")} / t·km`;
