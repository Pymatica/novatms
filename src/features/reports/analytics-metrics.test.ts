import { describe, it, expect } from "vitest";
import {
  corridorCptkm, corridorOtif, fleetComparison, monthlyFinancial,
  globalOtif, avgCptkmAll, isOwnFleet, corridor,
} from "./analytics-metrics";
import type { Trip, Order, Vehicle, TripLiquidation, Invoice } from "@/mocks/types";

// ─── fixtures ─────────────────────────────────────────────────────────────────

const makeTrip = (id: string, overrides: Partial<Trip> = {}): Trip => ({
  id, code: `VJ-${id}`, orderId: `o${id}`, vehicleId: "v1",
  vehiclePlate: "AB-1234", driverId: "d1", driverName: "Juan",
  status: "completado", progress: 100, etaMinutes: 0,
  routeId: "r1", stops: [], plannedAt: "2026-06-10T06:00:00Z",
  startedAt: "2026-06-10T06:00:00Z", completedAt: "2026-06-10T14:00:00Z",
  distanceKm: 500, activityLog: [], notes: [], incidentCount: 0,
  events: [], carrierId: "car1", carrierName: "Transportes ABC",
  ...overrides,
});

const makeOrder = (id: string, overrides: Partial<Order> = {}): Order => ({
  id, code: `ORD-${id}`, status: "entregada",
  customerId: "c1", customerName: "Cliente", createdAt: "2026-06-01T00:00:00Z",
  origin: "Santiago", originCity: "Santiago",
  destination: "Concepción", destinationCity: "Concepción",
  stops: [], documents: [],
  cargo: { description: "General", weightKg: 10_000, volumeM3: 20, units: 100 },
  cost: { freight: 400_000, tolls: 20_000, fuel: 80_000, other: 0, total: 500_000 },
  tripIds: [], rateId: "r1",
  ...overrides,
});

const makeVehicle = (id: string, capacityKg = 28_000): Vehicle => ({
  id, plate: "AB-1234", type: "Tracto", brand: "Volvo", model: "FH",
  year: 2022, status: "disponible", capacityKg, branchId: "b1",
  vin: "VIN1", odometerKm: 100_000, fuelType: "diésel", tankCapacityL: 600,
  acquisitionDate: "2022-01-01", acquisitionCost: 70_000_000,
  assignedDriverId: "d1", serviceIntervalKm: 20_000, lastServiceKm: 90_000,
  technicalReviewExpiry: "2027-01-01", circulationPermitExpiry: "2027-01-01",
  insuranceExpiry: "2027-01-01",
});

const makeLiq = (tripId: string, realCost: number, revenue: number): TripLiquidation => ({
  id: `liq-${tripId}`, tripId, orderId: `o${tripId}`, status: "aprobada",
  expenses: [], plannedCost: 500_000, realCost, revenue,
  variance: realCost - 500_000, variancePct: ((realCost - 500_000) / 500_000) * 100,
  margin: revenue - realCost, marginPct: ((revenue - realCost) / revenue) * 100,
  createdAt: "2026-06-11T00:00:00Z", createdBy: "Operador",
});

// ─── corridor ─────────────────────────────────────────────────────────────────

describe("corridor", () => {
  it("formatea correctamente", () => {
    expect(corridor("Santiago", "Concepción")).toBe("Santiago → Concepción");
  });
});

// ─── isOwnFleet ───────────────────────────────────────────────────────────────

describe("isOwnFleet", () => {
  it("car1–car3 son flota propia", () => {
    expect(isOwnFleet(makeTrip("t1", { carrierId: "car1" }))).toBe(true);
    expect(isOwnFleet(makeTrip("t1", { carrierId: "car3" }))).toBe(true);
  });
  it("car4+ son subcontratados", () => {
    expect(isOwnFleet(makeTrip("t1", { carrierId: "car4" }))).toBe(false);
  });
  it("sin carrierId = propia", () => {
    expect(isOwnFleet(makeTrip("t1", { carrierId: undefined }))).toBe(true);
  });
});

// ─── corridorCptkm ────────────────────────────────────────────────────────────

describe("corridorCptkm", () => {
  it("calcula cptkm correctamente", () => {
    const trip = makeTrip("t1");
    const order = makeOrder("t1");  // 10t, 500km, costo 500k
    const orderMap = new Map([["ot1", order]]);
    const liqMap   = new Map<string, TripLiquidation>();

    const result = corridorCptkm([trip], orderMap, liqMap);
    expect(result).toHaveLength(1);
    // cptkm = 500_000 / (10 × 500) = 100 CLP/t·km
    expect(result[0].cptkm).toBe(100);
    expect(result[0].corridor).toBe("Santiago → Concepción");
  });

  it("usa costo real de liquidación cuando existe", () => {
    const trip = makeTrip("t1");
    const order = makeOrder("t1");
    const orderMap = new Map([["ot1", order]]);
    const liq = makeLiq("t1", 600_000, 800_000);
    const liqMap = new Map([["t1", liq]]);

    const result = corridorCptkm([trip], orderMap, liqMap);
    expect(result[0].cptkm).toBe(120); // 600k / 5000 t·km
  });

  it("ignora viajes no completados", () => {
    const trip = makeTrip("t1", { status: "en_curso" });
    const order = makeOrder("t1");
    const result = corridorCptkm([trip], new Map([["ot1", order]]), new Map());
    expect(result).toHaveLength(0);
  });

  it("agrupa por corredor", () => {
    const t1 = makeTrip("t1");
    const t2 = makeTrip("t2", { orderId: "ot2" });
    const o1 = makeOrder("t1");
    const o2 = makeOrder("t2");
    const orderMap = new Map([["ot1", o1], ["ot2", o2]]);
    const result = corridorCptkm([t1, t2], orderMap, new Map());
    expect(result).toHaveLength(1);
    expect(result[0].tripCount).toBe(2);
  });
});

// ─── corridorOtif ─────────────────────────────────────────────────────────────

describe("corridorOtif", () => {
  it("100% cuando todos a tiempo y sin incidentes", () => {
    const trips = [
      makeTrip("t1", { delayMinutes: 0 }),
      makeTrip("t2", { orderId: "ot2", delayMinutes: 0 }),
    ];
    const orderMap = new Map([["ot1", makeOrder("t1")], ["ot2", makeOrder("t2")]]);
    const result = corridorOtif(trips, orderMap);
    expect(result[0].otifPct).toBe(100);
    expect(result[0].onTimePct).toBe(100);
  });

  it("50% cuando la mitad llega tarde", () => {
    const trips = [
      makeTrip("t1", { delayMinutes: 0 }),
      makeTrip("t2", { orderId: "ot2", delayMinutes: 45, status: "retrasado" }),
    ];
    const orderMap = new Map([["ot1", makeOrder("t1")], ["ot2", makeOrder("t2")]]);
    const result = corridorOtif(trips, orderMap);
    expect(result[0].onTimePct).toBe(50);
    expect(result[0].delayedCount).toBe(1);
  });

  it("ignora viajes programados", () => {
    const trip = makeTrip("t1", { status: "programado" });
    const result = corridorOtif([trip], new Map([["ot1", makeOrder("t1")]]));
    expect(result).toHaveLength(0);
  });
});

// ─── fleetComparison ──────────────────────────────────────────────────────────

describe("fleetComparison", () => {
  it("separa propia y subcontratada", () => {
    const own = makeTrip("t1", { carrierId: "car1" });
    const sub = makeTrip("t2", { orderId: "ot2", carrierId: "car5" });
    const orderMap = new Map([["ot1", makeOrder("t1")], ["ot2", makeOrder("t2")]]);
    const vehicleMap = new Map([["v1", makeVehicle("v1")]]);
    const result = fleetComparison([own, sub], orderMap, vehicleMap, new Map());
    const segments = result.map((r) => r.segment);
    expect(segments).toContain("propia");
    expect(segments).toContain("subcontratada");
  });

  it("calcula cpk correctamente", () => {
    const trip = makeTrip("t1", { carrierId: "car1", distanceKm: 500 });
    const liq = makeLiq("t1", 500_000, 700_000);
    const orderMap = new Map([["ot1", makeOrder("t1")]]);
    const vehicleMap = new Map([["v1", makeVehicle("v1")]]);
    const liqMap = new Map([["t1", liq]]);
    const result = fleetComparison([trip], orderMap, vehicleMap, liqMap);
    const propia = result.find((r) => r.segment === "propia")!;
    expect(propia.avgCpk).toBe(1000); // 500_000 / 500km
  });
});

// ─── monthlyFinancial ─────────────────────────────────────────────────────────

describe("monthlyFinancial", () => {
  const inv: Invoice = {
    id: "i1", orderId: "o1", customerId: "c1", customerName: "C",
    issuedAt: "2026-06-01T00:00:00Z", dueDate: "2026-07-01T00:00:00Z",
    status: "pagada", net: 840_336, iva: 159_664, total: 1_000_000,
    branchId: "b1", paymentTermDays: 30, items: [], notes: undefined,
  };
  const liq = makeLiq("t1", 600_000, 0);

  it("agrupa por mes", () => {
    const result = monthlyFinancial([inv], [liq]);
    const jun = result.find((r) => r.month === "2026-06");
    expect(jun).toBeDefined();
    expect(jun!.revenue).toBeCloseTo(1.0, 0); // ~1M CLP = 1.0 MM$
  });

  it("vacío → array vacío", () => {
    expect(monthlyFinancial([], [])).toHaveLength(0);
  });
});

// ─── globalOtif ──────────────────────────────────────────────────────────────

describe("globalOtif", () => {
  it("0 sin viajes activos", () => {
    expect(globalOtif([])).toBe(0);
    expect(globalOtif([makeTrip("t1", { status: "programado" })])).toBe(0);
  });

  it("calcula correctamente", () => {
    const trips = [
      makeTrip("t1", { status: "completado", delayMinutes: 0 }),
      makeTrip("t2", { status: "completado", delayMinutes: 0 }),
      makeTrip("t3", { status: "retrasado",  delayMinutes: 45 }),
      makeTrip("t4", { status: "completado", delayMinutes: 20 }),
    ];
    expect(globalOtif(trips)).toBe(50); // 2 de 4 a tiempo
  });
});

// ─── avgCptkmAll ─────────────────────────────────────────────────────────────

describe("avgCptkmAll", () => {
  it("0 con array vacío", () => expect(avgCptkmAll([])).toBe(0));

  it("promedia ponderado por viajes", () => {
    const entries = [
      { corridor: "A→B", originCity: "A", destinationCity: "B", cptkm: 100, tripCount: 2, avgDistanceKm: 500, avgWeightTonne: 10, totalCost: 1_000_000 },
      { corridor: "C→D", originCity: "C", destinationCity: "D", cptkm: 200, tripCount: 2, avgDistanceKm: 500, avgWeightTonne: 10, totalCost: 2_000_000 },
    ];
    expect(avgCptkmAll(entries)).toBe(150);
  });
});
