import type { TripLiquidation, TripExpense, LiquidationStatus, ExpenseCategory } from "./types";
import { trips } from "./trips";
import { orders } from "./orders";

const STATUSES: LiquidationStatus[] = ["aprobada", "aprobada", "aprobada", "enviada", "borrador", "rechazada"];

function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
}

function makeExpenses(
  i: number,
  plannedFuel: number,
  plannedTolls: number,
  distanceKm: number,
): TripExpense[] {
  const expenses: TripExpense[] = [];
  const baseDate = `2026-06-${String((i % 14) + 2).padStart(2, "0")}`;

  // Combustible — siempre presente, varianza ±20%
  const fuelVariance = 1 + ((i % 5) - 2) * 0.1; // 0.8 a 1.2
  expenses.push({
    id: `exp-${i}-fuel`,
    category: "combustible" as ExpenseCategory,
    description: `Combustible — ${distanceKm} km`,
    amount: Math.round(plannedFuel * fuelVariance),
    date: baseDate,
    receipt: `BOL-${10000 + i * 7}`,
  });

  // Peajes — varianza menor ±5%
  const tollVariance = 1 + ((i % 3) - 1) * 0.05;
  if (plannedTolls > 0) {
    expenses.push({
      id: `exp-${i}-toll`,
      category: "peajes" as ExpenseCategory,
      description: "Peajes autopista",
      amount: Math.round(plannedTolls * tollVariance),
      date: baseDate,
      receipt: `PEAJE-${5000 + i * 13}`,
    });
  }

  // Viáticos — conductor, fijo según distancia
  const viaticos = distanceKm > 400 ? 65_000 : distanceKm > 150 ? 40_000 : 20_000;
  expenses.push({
    id: `exp-${i}-viat`,
    category: "viáticos" as ExpenseCategory,
    description: "Viáticos conductor",
    amount: viaticos,
    date: baseDate,
  });

  // Reparación — solo algunos viajes (i % 5 === 0)
  if (i % 5 === 0) {
    expenses.push({
      id: `exp-${i}-rep`,
      category: "reparación" as ExpenseCategory,
      description: "Reparación en ruta — neumático",
      amount: 85_000,
      date: addDays(baseDate, 1).slice(0, 10),
      receipt: `TALLER-${3000 + i}`,
    });
  }

  // Otro — misc
  if (i % 4 === 0) {
    expenses.push({
      id: `exp-${i}-other`,
      category: "otro" as ExpenseCategory,
      description: "Lavado y sanitización unidad",
      amount: 18_000,
      date: baseDate,
    });
  }

  return expenses;
}

const completedTrips = trips.filter((t) => t.status === "completado");

export const liquidations: TripLiquidation[] = completedTrips.map((trip, i) => {
  const order = orders.find((o) => o.id === trip.orderId);
  const plannedCost = order?.cost.total ?? 500_000;
  const plannedFuel = order?.cost.fuel ?? 80_000;
  const plannedTolls = order?.cost.tolls ?? 20_000;
  const revenue = order?.cost.freight ?? 300_000;

  const expenses = makeExpenses(i, plannedFuel, plannedTolls, trip.distanceKm);
  const realCost = expenses.reduce((s, e) => s + e.amount, 0);
  const variance = realCost - plannedCost;
  const variancePct = plannedCost > 0 ? (variance / plannedCost) * 100 : 0;
  const margin = revenue - realCost;
  const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0;

  const status: LiquidationStatus = STATUSES[i % STATUSES.length];
  const createdAt = addDays(trip.plannedAt, 1);

  return {
    id: `liq-${trip.id}`,
    tripId: trip.id,
    orderId: trip.orderId,
    status,
    expenses,
    plannedCost,
    realCost,
    revenue,
    variance,
    variancePct,
    margin,
    marginPct,
    submittedAt: status !== "borrador" ? addDays(createdAt, 1) : undefined,
    approvedAt:  status === "aprobada"  ? addDays(createdAt, 2) : undefined,
    approvedBy:  status === "aprobada"  ? "Jefe de Operaciones" : undefined,
    rejectedAt:  status === "rechazada" ? addDays(createdAt, 2) : undefined,
    rejectionNote: status === "rechazada" ? "Falta respaldo de gastos de reparación — solicitar factura del taller" : undefined,
    createdAt,
    createdBy: "Operador",
    notes: i % 3 === 0 ? "Viaje con retraso en descarga. Cliente informado." : undefined,
  };
});

// Mutable copy para mutaciones
export const liquidationsData: TripLiquidation[] = liquidations.map((l) => ({ ...l, expenses: [...l.expenses] }));
