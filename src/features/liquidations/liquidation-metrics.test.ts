import { describe, it, expect } from "vitest";
import {
  varianceLevel, costVariance, marginLevel, computeMargin,
  expenseSummary, avgVariancePct, avgMarginPct, pendingApprovalCount,
} from "./liquidation-metrics";
import type { TripExpense, TripLiquidation } from "@/mocks/types";

// ─── varianceLevel ────────────────────────────────────────────────────────────

describe("varianceLevel", () => {
  it("ok cuando varianza ≤ 10%", () => {
    expect(varianceLevel(0)).toBe("ok");
    expect(varianceLevel(10)).toBe("ok");
    expect(varianceLevel(-10)).toBe("ok");
  });
  it("alerta entre 11% y 25%", () => {
    expect(varianceLevel(11)).toBe("alerta");
    expect(varianceLevel(25)).toBe("alerta");
  });
  it("crítico sobre 25%", () => {
    expect(varianceLevel(26)).toBe("crítico");
    expect(varianceLevel(60)).toBe("crítico");
  });
  it("usa valor absoluto para varianza negativa", () => {
    expect(varianceLevel(-30)).toBe("crítico");
  });
});

// ─── costVariance ─────────────────────────────────────────────────────────────

describe("costVariance", () => {
  it("sobrecosto positivo", () => {
    const r = costVariance(500_000, 600_000);
    expect(r.variance).toBe(100_000);
    expect(r.variancePct).toBeCloseTo(20, 0);
    expect(r.level).toBe("alerta");
  });
  it("ahorro negativo", () => {
    const r = costVariance(500_000, 450_000);
    expect(r.variance).toBe(-50_000);
    expect(r.variancePct).toBeCloseTo(-10, 0);
    expect(r.level).toBe("ok");
  });
  it("planned = 0 no divide por cero", () => {
    const r = costVariance(0, 50_000);
    expect(r.variancePct).toBe(0);
  });
});

// ─── marginLevel ─────────────────────────────────────────────────────────────

describe("marginLevel", () => {
  it("excelente ≥ 20%", () => expect(marginLevel(20)).toBe("excelente"));
  it("aceptable 8–19%", () => expect(marginLevel(15)).toBe("aceptable"));
  it("bajo 0–7%", () => expect(marginLevel(5)).toBe("bajo"));
  it("negativo < 0", () => expect(marginLevel(-5)).toBe("negativo"));
});

// ─── computeMargin ───────────────────────────────────────────────────────────

describe("computeMargin", () => {
  it("margen positivo", () => {
    const r = computeMargin(1_000_000, 800_000);
    expect(r.margin).toBe(200_000);
    expect(r.marginPct).toBe(20);
    expect(r.level).toBe("excelente");
  });
  it("margen negativo", () => {
    const r = computeMargin(800_000, 900_000);
    expect(r.margin).toBe(-100_000);
    expect(r.level).toBe("negativo");
  });
  it("revenue = 0 no divide por cero", () => {
    const r = computeMargin(0, 100_000);
    expect(r.marginPct).toBe(0);
  });
});

// ─── expenseSummary ──────────────────────────────────────────────────────────

describe("expenseSummary", () => {
  const expenses: TripExpense[] = [
    { id: "e1", category: "combustible", description: "Diesel", amount: 80_000, date: "2026-06-10" },
    { id: "e2", category: "peajes",      description: "Peaje", amount: 20_000, date: "2026-06-10" },
    { id: "e3", category: "combustible", description: "Diesel 2", amount: 20_000, date: "2026-06-11" },
  ];

  it("agrupa por categoría", () => {
    const s = expenseSummary(expenses);
    const fuel = s.find((e) => e.category === "combustible");
    expect(fuel?.total).toBe(100_000);
    expect(fuel?.count).toBe(2);
  });

  it("ordena por total descendente", () => {
    const s = expenseSummary(expenses);
    expect(s[0].category).toBe("combustible");
  });

  it("calcula porcentaje correcto", () => {
    const s = expenseSummary(expenses);
    const fuel = s.find((e) => e.category === "combustible")!;
    expect(fuel.pct).toBeCloseTo(83.3, 0);
  });

  it("vacío → array vacío", () => {
    expect(expenseSummary([])).toHaveLength(0);
  });
});

// ─── agregados ───────────────────────────────────────────────────────────────

const makeLiq = (variancePct: number, marginPct: number, status: TripLiquidation["status"] = "aprobada"): TripLiquidation => ({
  id: "l1", tripId: "t1", orderId: "o1", status,
  expenses: [], plannedCost: 500_000, realCost: 550_000,
  revenue: 700_000, variance: 50_000, variancePct,
  margin: 150_000, marginPct, createdAt: "2026-06-10T00:00:00Z", createdBy: "Operador",
});

describe("avgVariancePct", () => {
  it("0 con array vacío", () => expect(avgVariancePct([])).toBe(0));
  it("promedia correctamente", () => {
    expect(avgVariancePct([makeLiq(10, 15), makeLiq(20, 10)])).toBe(15);
  });
});

describe("avgMarginPct", () => {
  it("promedia márgenes", () => {
    expect(avgMarginPct([makeLiq(5, 20), makeLiq(5, 10)])).toBe(15);
  });
});

describe("pendingApprovalCount", () => {
  it("cuenta sólo enviadas", () => {
    const liqs = [
      makeLiq(5, 15, "enviada"),
      makeLiq(5, 15, "aprobada"),
      makeLiq(5, 15, "enviada"),
      makeLiq(5, 15, "borrador"),
    ];
    expect(pendingApprovalCount(liqs)).toBe(2);
  });
});
