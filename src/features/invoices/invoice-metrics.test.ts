import { describe, it, expect } from "vitest";
import { daysOverdue, daysUntilDue, agingBucket, agingReport, dso, collectionRate } from "./invoice-metrics";
import type { Invoice } from "@/mocks/types";

const NOW = new Date("2026-06-17T00:00:00Z");

const BASE: Invoice = {
  id: "f1", code: "FAC-001", orderId: "o1", orderCode: "OT-001",
  customerId: "cu1", customerName: "Cliente Test",
  issuedAt: "2026-05-01T10:00:00Z",
  dueDate:  "2026-05-31T10:00:00Z",
  status: "vencida",
  net: 1_000_000, iva: 190_000, total: 1_190_000,
  branchId: "b1", paymentTermDays: 30,
  items: [],
};

describe("daysOverdue", () => {
  it("devuelve días desde el vencimiento para facturas vencidas", () => {
    // dueDate 31-may T10:00, NOW 17-jun T00:00 → floor(16.58d) = 16
    expect(daysOverdue(BASE, NOW)).toBe(16);
  });

  it("devuelve 0 para facturas pagadas aunque la fecha pasó", () => {
    expect(daysOverdue({ ...BASE, status: "pagada" }, NOW)).toBe(0);
  });

  it("devuelve 0 para facturas pendientes", () => {
    expect(daysOverdue({ ...BASE, status: "pendiente" }, NOW)).toBe(0);
  });
});

describe("daysUntilDue", () => {
  it("positivo cuando la fecha aún no llega", () => {
    expect(daysUntilDue({ dueDate: "2026-07-17T10:00:00Z" }, NOW)).toBe(30);
  });

  it("negativo cuando ya venció", () => {
    expect(daysUntilDue({ dueDate: "2026-06-07T10:00:00Z" }, NOW)).toBe(-10);
  });
});

describe("agingBucket", () => {
  it("0-30 para hasta 30 días", () => expect(agingBucket(15)).toBe("0-30"));
  it("0-30 en exactamente 30 días", () => expect(agingBucket(30)).toBe("0-30"));
  it("31-60 para 31 a 60 días", () => expect(agingBucket(45)).toBe("31-60"));
  it("61-90 para 61 a 90 días", () => expect(agingBucket(75)).toBe("61-90"));
  it("+90 para más de 90 días", () => expect(agingBucket(120)).toBe("+90"));
});

describe("agingReport", () => {
  const invoices: Invoice[] = [
    { ...BASE, id: "f1", status: "vencida", dueDate: "2026-06-10T00:00:00Z" },  // 7d overdue → 0-30
    { ...BASE, id: "f2", status: "vencida", dueDate: "2026-05-10T00:00:00Z" },  // 38d overdue → 31-60
    { ...BASE, id: "f3", status: "vencida", dueDate: "2026-03-10T00:00:00Z" },  // ~99d overdue → +90
    { ...BASE, id: "f4", status: "pagada",  dueDate: "2026-05-01T00:00:00Z" },  // ignored
  ];

  it("solo incluye facturas vencidas", () => {
    const report = agingReport(invoices, NOW);
    const total = report.reduce((s, e) => s + e.count, 0);
    expect(total).toBe(3);
  });

  it("clasifica correctamente en buckets", () => {
    const report = agingReport(invoices, NOW);
    const byBucket = Object.fromEntries(report.map((e) => [e.bucket, e]));
    expect(byBucket["0-30"].count).toBe(1);
    expect(byBucket["31-60"].count).toBe(1);
    expect(byBucket["+90"].count).toBe(1);
    expect(byBucket["61-90"].count).toBe(0);
  });
});

describe("dso", () => {
  it("devuelve 0 si no hay facturas pagadas", () => {
    expect(dso([])).toBe(0);
    expect(dso([{ ...BASE, status: "pendiente" }])).toBe(0);
  });

  it("calcula el promedio de días hasta cobro", () => {
    const invoices: Invoice[] = [
      { ...BASE, status: "pagada", issuedAt: "2026-05-01T00:00:00Z", paidAt: "2026-05-11T00:00:00Z" }, // 10d
      { ...BASE, status: "pagada", issuedAt: "2026-05-01T00:00:00Z", paidAt: "2026-05-31T00:00:00Z" }, // 30d
    ];
    expect(dso(invoices)).toBe(20);
  });
});

describe("collectionRate", () => {
  it("devuelve 0 para lista vacía", () => expect(collectionRate([])).toBe(0));

  it("calcula % de facturas pagadas sobre el total", () => {
    const invoices: Invoice[] = [
      { ...BASE, status: "pagada" },
      { ...BASE, status: "pagada" },
      { ...BASE, status: "vencida" },
      { ...BASE, status: "pendiente" },
    ];
    expect(collectionRate(invoices)).toBe(50);
  });

  it("100% cuando todas están pagadas", () => {
    expect(collectionRate([{ ...BASE, status: "pagada" }])).toBe(100);
  });
});
