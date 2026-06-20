import { describe, it, expect } from "vitest";
import {
  fuelEfficiency, costPerKm, operatingCost, maintenanceState,
  documentStatus, complianceState, worstTireStatus, healthScore, healthLevel,
} from "./vehicle-metrics";

describe("fuelEfficiency", () => {
  it("calcula km/L tanque a tanque ignorando la primera carga", () => {
    // 3 cargas, 1300 km entre cada una, 500 L por carga.
    // distancia = 2600, litros (sin la primera) = 1000 → 2.6 km/L
    const eff = fuelEfficiency([
      { odometerKm: 100_000, liters: 500 },
      { odometerKm: 101_300, liters: 500 },
      { odometerKm: 102_600, liters: 500 },
    ]);
    expect(eff).toBe(2.6);
  });
  it("ordena por odómetro aunque vengan desordenadas", () => {
    const eff = fuelEfficiency([
      { odometerKm: 102_600, liters: 500 },
      { odometerKm: 100_000, liters: 500 },
      { odometerKm: 101_300, liters: 500 },
    ]);
    expect(eff).toBe(2.6);
  });
  it("devuelve null con menos de 2 cargas", () => {
    expect(fuelEfficiency([{ odometerKm: 100_000, liters: 500 }])).toBeNull();
  });
  it("devuelve null si no hay distancia recorrida", () => {
    expect(fuelEfficiency([
      { odometerKm: 100_000, liters: 500 },
      { odometerKm: 100_000, liters: 500 },
    ])).toBeNull();
  });
});

describe("costPerKm", () => {
  it("suma todos los costos y divide por la distancia", () => {
    const cpk = costPerKm({ fuelCost: 600_000, maintenanceCost: 200_000, tireCost: 100_000, tollCost: 100_000, distanceKm: 1000 });
    expect(cpk).toBe(1000); // 1.000.000 / 1000
  });
  it("devuelve 0 si no hay distancia", () => {
    expect(costPerKm({ fuelCost: 1, maintenanceCost: 1, tireCost: 1, tollCost: 1, distanceKm: 0 })).toBe(0);
  });
});

describe("operatingCost", () => {
  it("suma los cuatro componentes", () => {
    expect(operatingCost({ fuelCost: 100, maintenanceCost: 200, tireCost: 50, tollCost: 25 })).toBe(375);
  });
});

describe("maintenanceState", () => {
  const interval = 20_000;
  it("marca vencido cuando se pasó el hito", () => {
    const s = maintenanceState({ odometerKm: 122_000, lastServiceKm: 100_000, serviceIntervalKm: interval });
    expect(s.nextServiceKm).toBe(120_000);
    expect(s.kmUntil).toBe(-2_000);
    expect(s.urgency).toBe("vencido");
  });
  it("marca próximo cuando falta ≤10% del intervalo", () => {
    const s = maintenanceState({ odometerKm: 119_000, lastServiceKm: 100_000, serviceIntervalKm: interval });
    expect(s.kmUntil).toBe(1_000);
    expect(s.urgency).toBe("próximo");
  });
  it("marca ok cuando falta bastante", () => {
    const s = maintenanceState({ odometerKm: 105_000, lastServiceKm: 100_000, serviceIntervalKm: interval });
    expect(s.urgency).toBe("ok");
  });
});

describe("documentStatus", () => {
  const now = new Date("2026-06-17T00:00:00Z");
  it("vencido si la fecha ya pasó", () => {
    expect(documentStatus("2026-06-01", now).status).toBe("vencido");
  });
  it("por_vencer si vence dentro de 30 días", () => {
    expect(documentStatus("2026-07-05", now).status).toBe("por_vencer");
  });
  it("vigente si vence más allá de 30 días", () => {
    expect(documentStatus("2026-12-01", now).status).toBe("vigente");
  });
});

describe("complianceState", () => {
  const now = new Date("2026-06-17T00:00:00Z");
  it("overall toma el peor estado y cuenta vencidos/por vencer", () => {
    const c = complianceState({
      technicalReviewExpiry: "2026-06-01",  // vencido
      circulationPermitExpiry: "2026-07-01", // por vencer
      insuranceExpiry: "2027-01-01",         // vigente
    }, now);
    expect(c.overall).toBe("vencido");
    expect(c.expiredCount).toBe(1);
    expect(c.expiringCount).toBe(1);
  });
  it("overall vigente cuando todo está al día", () => {
    const c = complianceState({
      technicalReviewExpiry: "2027-01-01",
      circulationPermitExpiry: "2027-02-01",
      insuranceExpiry: "2027-03-01",
    }, now);
    expect(c.overall).toBe("vigente");
    expect(c.expiredCount).toBe(0);
  });
});

describe("worstTireStatus", () => {
  it("devuelve el peor estado presente", () => {
    expect(worstTireStatus([{ status: "ok" }, { status: "cambiar" }, { status: "desgaste" }])).toBe("cambiar");
  });
  it("ok si todos están ok", () => {
    expect(worstTireStatus([{ status: "ok" }, { status: "ok" }])).toBe("ok");
  });
});

describe("healthScore", () => {
  const healthy = {
    maintenance: "ok" as const,
    compliance: { expiredCount: 0, expiringCount: 0 } as any,
    tire: "ok" as const,
    inWorkshop: false,
  };
  it("vehículo sano puntúa 100", () => {
    expect(healthScore(healthy)).toBe(100);
  });
  it("documento vencido + mantenimiento vencido baja fuerte", () => {
    const s = healthScore({ ...healthy, maintenance: "vencido", compliance: { expiredCount: 1, expiringCount: 0 } as any });
    expect(s).toBe(55); // 100 - 25 - 20
  });
  it("nunca baja de 0", () => {
    const s = healthScore({ maintenance: "vencido", compliance: { expiredCount: 3, expiringCount: 0 } as any, tire: "cambiar", inWorkshop: true });
    expect(s).toBe(0);
  });
});

describe("healthLevel", () => {
  it(">=85 óptimo", () => expect(healthLevel(90)).toBe("óptimo"));
  it("65-84 bueno",  () => expect(healthLevel(70)).toBe("bueno"));
  it("40-64 atención", () => expect(healthLevel(50)).toBe("atención"));
  it("<40 crítico",  () => expect(healthLevel(30)).toBe("crítico"));
});
