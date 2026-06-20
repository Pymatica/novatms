import { describe, it, expect } from "vitest";
import {
  vehicleFitForOrders, fillRate, avgFillRate, consolidationCandidates,
  requiresColdChain, isColdChainVehicle, derivedVolumeCapacityM3,
} from "./planning-metrics";
import type { Vehicle, Order } from "@/mocks/types";

// ─── fixtures ──────────────────────────────────────────────────────────────────

const makeVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
  id: "v1", plate: "AB-1234", type: "Tracto", brand: "Volvo", model: "FH 460",
  year: 2022, status: "disponible", capacityKg: 28_000, branchId: "b1",
  vin: "9BWVO00001P004521", odometerKm: 120_000, fuelType: "diésel",
  tankCapacityL: 600, acquisitionDate: "2022-01-15", acquisitionCost: 75_000_000,
  assignedDriverId: "d1", serviceIntervalKm: 20_000, lastServiceKm: 105_000,
  technicalReviewExpiry: "2027-01-01", circulationPermitExpiry: "2027-01-01",
  insuranceExpiry: "2027-01-01",
  ...overrides,
});

const makeCargo = (overrides: Partial<Order["cargo"]> = {}): Order["cargo"] => ({
  description: "Electrónica general", weightKg: 10_000, volumeM3: 20, units: 100,
  ...overrides,
});

const makeOrder = (id: string, overrides: Partial<Order> = {}): Order => ({
  id, code: `ORD-${id}`, status: "planificada",
  customerId: "c1", customerName: "Cliente Test",
  origin: "Santiago Centro", originCity: "Santiago",
  destination: "Concepción Centro", destinationCity: "Concepción",
  createdAt: "2026-06-10T08:00:00Z",
  stops: [
    { id: "s1", sequence: 0, type: "origen", address: "Av. Libertad 100", city: "Santiago", lat: -33.45, lng: -70.66, plannedAt: "2026-06-11T08:00:00Z" },
    { id: "s2", sequence: 1, type: "destino", address: "Av. Ohiggins 200", city: "Concepción", lat: -36.82, lng: -73.04, plannedAt: "2026-06-11T18:00:00Z" },
  ],
  cargo: makeCargo(), documents: [], cost: { freight: 500_000, tolls: 20_000, fuel: 80_000, other: 0, total: 600_000 },
  tripIds: [], rateId: "r1",
  ...overrides,
});

// ─── derivedVolumeCapacityM3 ────────────────────────────────────────────────

describe("derivedVolumeCapacityM3", () => {
  it("tracto 28t → ~78 m³", () => {
    expect(derivedVolumeCapacityM3(makeVehicle({ capacityKg: 28_000 }))).toBe(78);
  });
  it("camión 9t → ~25 m³", () => {
    expect(derivedVolumeCapacityM3(makeVehicle({ capacityKg: 9_000 }))).toBe(25);
  });
});

// ─── requiresColdChain ───────────────────────────────────────────────────────

describe("requiresColdChain", () => {
  it("detecta carga refrigerada", () => {
    expect(requiresColdChain(makeCargo({ description: "Lácteos refrigerados" }))).toBe(true);
  });
  it("detecta farmacéutico", () => {
    expect(requiresColdChain(makeCargo({ description: "Productos farmacéuticos" }))).toBe(true);
  });
  it("carga general no requiere", () => {
    expect(requiresColdChain(makeCargo({ description: "Electrónica general" }))).toBe(false);
  });
});

// ─── isColdChainVehicle ──────────────────────────────────────────────────────

describe("isColdChainVehicle", () => {
  it("tracto normal no es cadena de frío", () => {
    expect(isColdChainVehicle(makeVehicle({ type: "Tracto" }))).toBe(false);
  });
  it("detecta Refrigerado en nombre de tipo", () => {
    expect(isColdChainVehicle(makeVehicle({ type: "Camión Refrigerado" }))).toBe(true);
  });
});

// ─── vehicleFitForOrders ────────────────────────────────────────────────────

describe("vehicleFitForOrders", () => {
  it("sin órdenes → score 100 apto", () => {
    const r = vehicleFitForOrders(makeVehicle(), []);
    expect(r.score).toBe(100);
    expect(r.level).toBe("apto");
  });

  it("carga dentro de capacidad → apto", () => {
    const o = makeOrder("o1", { cargo: makeCargo({ weightKg: 15_000, volumeM3: 30 }) });
    const r = vehicleFitForOrders(makeVehicle(), [o]);
    expect(r.level).toBe("apto");
    expect(r.issues).toHaveLength(0);
    expect(r.weightPct).toBeCloseTo(53.6, 0);
  });

  it("sobrecarga → no_apto con issue bloqueante", () => {
    const o = makeOrder("o1", { cargo: makeCargo({ weightKg: 30_000, volumeM3: 10 }) });
    const r = vehicleFitForOrders(makeVehicle(), [o]);
    expect(r.level).toBe("no_apto");
    expect(r.score).toBe(0);
    expect(r.issues.length).toBeGreaterThan(0);
  });

  it("carga alta (>90%) → advertencia", () => {
    const o = makeOrder("o1", { cargo: makeCargo({ weightKg: 26_000, volumeM3: 10 }) });
    const r = vehicleFitForOrders(makeVehicle(), [o]);
    expect(r.level).toBe("advertencia");
    expect(r.warnings.length).toBeGreaterThan(0);
    expect(r.score).toBeGreaterThan(0);
  });

  it("carga requiere frío y vehículo no refrigerado → no_apto", () => {
    const o = makeOrder("o1", { cargo: makeCargo({ weightKg: 5_000, volumeM3: 10, description: "Lácteos refrigerados" }) });
    const r = vehicleFitForOrders(makeVehicle({ type: "Tracto" }), [o]);
    expect(r.level).toBe("no_apto");
    expect(r.issues.some((i) => i.includes("frío"))).toBe(true);
  });

  it("fill rate bajo (<30%) genera advertencia", () => {
    const o = makeOrder("o1", { cargo: makeCargo({ weightKg: 3_000, volumeM3: 5 }) });
    const r = vehicleFitForOrders(makeVehicle(), [o]);
    expect(r.warnings.some((w) => w.toLowerCase().includes("fill rate"))).toBe(true);
  });

  it("acumula peso de múltiples órdenes", () => {
    const o1 = makeOrder("o1", { cargo: makeCargo({ weightKg: 14_000, volumeM3: 20 }) });
    const o2 = makeOrder("o2", { cargo: makeCargo({ weightKg: 15_000, volumeM3: 20 }) });
    const r = vehicleFitForOrders(makeVehicle(), [o1, o2]);
    expect(r.level).toBe("no_apto");
    expect(r.issues.some((i) => i.includes("Sobrecarga"))).toBe(true);
  });
});

// ─── fillRate ────────────────────────────────────────────────────────────────

describe("fillRate", () => {
  it("50% de carga", () => expect(fillRate(14_000, 28_000)).toBe(50));
  it("satura en 100%", () => expect(fillRate(35_000, 28_000)).toBe(100));
  it("0 cuando sin capacidad", () => expect(fillRate(100, 0)).toBe(0));
});

// ─── avgFillRate ─────────────────────────────────────────────────────────────

describe("avgFillRate", () => {
  it("0 con array vacío", () => expect(avgFillRate([])).toBe(0));
  it("promedia correctamente", () => {
    expect(avgFillRate([
      { weightKg: 14_000, capacityKg: 28_000 }, // 50%
      { weightKg: 21_000, capacityKg: 28_000 }, // 75%
    ])).toBe(63);
  });
});

// ─── consolidationCandidates ─────────────────────────────────────────────────

describe("consolidationCandidates", () => {
  it("sin órdenes → vacío", () => expect(consolidationCandidates([])).toHaveLength(0));

  it("orden única por corredor → no aparece", () => {
    const o = makeOrder("o1");
    expect(consolidationCandidates([o])).toHaveLength(0);
  });

  it("dos órdenes misma ruta → grupo", () => {
    const o1 = makeOrder("o1");
    const o2 = makeOrder("o2");
    const groups = consolidationCandidates([o1, o2]);
    expect(groups).toHaveLength(1);
    expect(groups[0].orders).toHaveLength(2);
    expect(groups[0].corridor).toBe("Santiago → Concepción");
  });

  it("órdenes en rutas distintas → grupos separados", () => {
    const o1 = makeOrder("o1");
    const o2 = makeOrder("o2", { originCity: "Valparaíso", destinationCity: "Antofagasta" });
    const o3 = makeOrder("o3", { originCity: "Valparaíso", destinationCity: "Antofagasta" });
    const groups = consolidationCandidates([o1, o2, o3]);
    expect(groups).toHaveLength(1);
    expect(groups[0].originCity).toBe("Valparaíso");
  });

  it("peso combinado excesivo → no se sugiere", () => {
    const heavy = makeCargo({ weightKg: 20_000, volumeM3: 50 });
    const o1 = makeOrder("o1", { cargo: heavy });
    const o2 = makeOrder("o2", { cargo: heavy });
    // 40_000 kg > MAX_CONSOLIDATION_KG * 1.1 → excluido
    expect(consolidationCandidates([o1, o2])).toHaveLength(0);
  });

  it("clasifica potencial de ahorro: 3+ órdenes → alta", () => {
    const orders = ["o1", "o2", "o3"].map((id) => makeOrder(id, {
      cargo: makeCargo({ weightKg: 3_000, volumeM3: 5 }),
    }));
    const groups = consolidationCandidates(orders);
    expect(groups[0].savingsPotential).toBe("alta");
  });
});
