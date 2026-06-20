import { describe, it, expect } from "vitest";
import {
  customerHealthScore, healthLevel, creditUtilizationPct, fmtClp,
} from "./customer-health";

const base = { invoicesOverdue: 0, overdueAmount: 0, outstandingAmount: 0, creditLimit: 10_000_000, activeOrders: 0, totalOrders: 5 };

describe("customerHealthScore", () => {
  it("cliente sin deudas vencidas ni órdenes activas parte con score base + bonificación pago", () => {
    const score = customerHealthScore(base);
    expect(score).toBe(85); // 70 base + 15 pago perfecto
  });

  it("una factura vencida penaliza 20 puntos", () => {
    const score = customerHealthScore({ ...base, invoicesOverdue: 1, overdueAmount: 500_000, outstandingAmount: 500_000 });
    expect(score).toBeLessThan(85 - 20);
  });

  it("dos facturas vencidas superan el umbral crítico", () => {
    const score = customerHealthScore({ ...base, invoicesOverdue: 2, overdueAmount: 2_000_000, outstandingAmount: 2_000_000 });
    expect(score).toBeLessThan(40);
  });

  it("alta utilización de crédito (>90%) penaliza 15 puntos adicionales", () => {
    const normal = customerHealthScore(base);
    const overloaded = customerHealthScore({ ...base, outstandingAmount: 9_500_000, creditLimit: 10_000_000 });
    expect(normal - overloaded).toBeGreaterThanOrEqual(15);
  });

  it("actividad positiva suma hasta +10", () => {
    const inactivo = customerHealthScore(base);
    const activo = customerHealthScore({ ...base, activeOrders: 2, totalOrders: 15 });
    expect(activo - inactivo).toBe(10);
  });

  it("nunca supera 100 ni baja de 0", () => {
    const max = customerHealthScore({ ...base, activeOrders: 10, totalOrders: 50 });
    const min = customerHealthScore({ ...base, invoicesOverdue: 10, outstandingAmount: 9_900_000 });
    expect(max).toBeLessThanOrEqual(100);
    expect(min).toBeGreaterThanOrEqual(0);
  });
});

describe("healthLevel", () => {
  it(">=85 es excelente", () => expect(healthLevel(90)).toBe("excelente"));
  it("65-84 es bueno",    () => expect(healthLevel(70)).toBe("bueno"));
  it("40-64 es alerta",   () => expect(healthLevel(50)).toBe("alerta"));
  it("<40 es critico",    () => expect(healthLevel(30)).toBe("critico"));
});

describe("creditUtilizationPct", () => {
  it("calcula el porcentaje usado del crédito", () => {
    expect(creditUtilizationPct(5_000_000, 10_000_000)).toBe(50);
  });
  it("satura en 100% aunque se exceda el límite", () => {
    expect(creditUtilizationPct(12_000_000, 10_000_000)).toBe(100);
  });
  it("devuelve 0 si no hay límite", () => {
    expect(creditUtilizationPct(5_000_000, 0)).toBe(0);
  });
});

describe("fmtClp", () => {
  it("formatea millones con 1 decimal", () => expect(fmtClp(1_500_000)).toBe("$1.5M"));
  it("formatea miles",                  () => expect(fmtClp(800_000)).toBe("$800K"));
  it("formatea valores pequeños",       () => expect(fmtClp(500)).toBe("$500"));
});
