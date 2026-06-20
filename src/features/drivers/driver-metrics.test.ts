import { describe, it, expect } from "vitest";
import { hoursServiceState, onTimeRate, safetyScore, driverScore, scoreLevel } from "./driver-metrics";

describe("hoursServiceState", () => {
  it("normal cuando se usa menos del 85% de la jornada", () => {
    const s = hoursServiceState({ hoursLast7Days: 38, weeklyHoursLimit: 60 });
    expect(s.pct).toBe(63);
    expect(s.remaining).toBe(22);
    expect(s.level).toBe("normal");
  });
  it("alerta cuando se alcanza ≥85%", () => {
    expect(hoursServiceState({ hoursLast7Days: 52, weeklyHoursLimit: 60 }).level).toBe("alerta");
  });
  it("excedido cuando supera el tope", () => {
    const s = hoursServiceState({ hoursLast7Days: 64, weeklyHoursLimit: 60 });
    expect(s.level).toBe("excedido");
    expect(s.remaining).toBe(0);
  });
});

describe("onTimeRate", () => {
  it("calcula puntualidad sobre viajes completados", () => {
    expect(onTimeRate({ completedTrips: 10, delayedTrips: 2 })).toBe(80);
  });
  it("100% si no hubo atrasos", () => {
    expect(onTimeRate({ completedTrips: 5, delayedTrips: 0 })).toBe(100);
  });
  it("0% si no hay viajes completados", () => {
    expect(onTimeRate({ completedTrips: 0, delayedTrips: 0 })).toBe(0);
  });
});

describe("safetyScore", () => {
  it("100 sin incidencias", () => expect(safetyScore({ incidents: 0 })).toBe(100));
  it("descuenta 15 por incidencia", () => expect(safetyScore({ incidents: 2 })).toBe(70));
  it("nunca baja de 0", () => expect(safetyScore({ incidents: 10 })).toBe(0));
});

describe("driverScore", () => {
  const base = { rating: 5, onTimeRate: 100, safetyScore: 100, complianceWorst: "vigente" as const, fatigue: "normal" as const };
  it("conductor perfecto puntúa 100", () => {
    expect(driverScore(base)).toBe(100);
  });
  it("documento vencido descuenta 15", () => {
    expect(driverScore({ ...base, complianceWorst: "vencido" })).toBe(85);
  });
  it("jornada excedida descuenta 15", () => {
    expect(driverScore({ ...base, fatigue: "excedido" })).toBe(85);
  });
  it("combina las dimensiones ponderadas", () => {
    // 0.4*80 + 0.3*80 + 0.3*60 = 32 + 24 + 18 = 74
    const s = driverScore({ rating: 4, onTimeRate: 80, safetyScore: 60, complianceWorst: "vigente", fatigue: "normal" });
    expect(s).toBe(74);
  });
  it("nunca baja de 0", () => {
    const s = driverScore({ rating: 0, onTimeRate: 0, safetyScore: 0, complianceWorst: "vencido", fatigue: "excedido" });
    expect(s).toBe(0);
  });
});

describe("scoreLevel", () => {
  it(">=85 excelente", () => expect(scoreLevel(90)).toBe("excelente"));
  it("70-84 bueno", () => expect(scoreLevel(75)).toBe("bueno"));
  it("50-69 regular", () => expect(scoreLevel(55)).toBe("regular"));
  it("<50 deficiente", () => expect(scoreLevel(40)).toBe("deficiente"));
});
