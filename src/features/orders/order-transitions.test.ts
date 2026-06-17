import { describe, it, expect, beforeEach } from "vitest";
import { orders } from "@/mocks/orders";
import { api } from "@/lib/api/client";

// Reset the first borrador order before each test to avoid state leakage
let borradorId: string;
let planificadaId: string;
let en_transitoId: string;
let entregadaId: string;
let canceladaId: string;

beforeEach(() => {
  // Find orders by original status (first occurrence of each)
  borradorId = orders.find((o) => o.status === "borrador")?.id ?? "";
  planificadaId = orders.find((o) => o.status === "planificada")?.id ?? "";
  en_transitoId = orders.find((o) => o.status === "en_transito")?.id ?? "";
  entregadaId = orders.find((o) => o.status === "entregada")?.id ?? "";
  canceladaId = orders.find((o) => o.status === "cancelada")?.id ?? "";
});

describe("updateOrderStatus — transiciones válidas", () => {
  it("borrador → planificada", async () => {
    if (!borradorId) return;
    const order = await api.updateOrderStatus(borradorId, "planificada");
    expect(order.status).toBe("planificada");
    // Reset so other tests aren't affected
    await api.updateOrderStatus(borradorId, "cancelada");
  });

  it("planificada → en_transito", async () => {
    if (!planificadaId) return;
    const order = await api.updateOrderStatus(planificadaId, "en_transito");
    expect(order.status).toBe("en_transito");
    await api.updateOrderStatus(planificadaId, "cancelada");
  });

  it("en_transito → entregada", async () => {
    if (!en_transitoId) return;
    const order = await api.updateOrderStatus(en_transitoId, "entregada");
    expect(order.status).toBe("entregada");
  });

  it("registra actividad tras cada transición", async () => {
    const tempId = orders.find((o) => o.status === "borrador" && o.id !== borradorId)?.id;
    if (!tempId) return;
    const before = orders.find((o) => o.id === tempId)!.activityLog.length;
    await api.updateOrderStatus(tempId, "planificada");
    const after = orders.find((o) => o.id === tempId)!.activityLog.length;
    expect(after).toBe(before + 1);
    await api.updateOrderStatus(tempId, "cancelada");
  });
});

describe("updateOrderStatus — transiciones inválidas", () => {
  it("rechaza borrador → en_transito", async () => {
    const safeOrder = orders.find((o) => o.status === "borrador" && o.id !== borradorId);
    if (!safeOrder) return;
    await expect(api.updateOrderStatus(safeOrder.id, "en_transito")).rejects.toThrow("Transición inválida");
  });

  it("rechaza entregada → cualquier estado", async () => {
    if (!entregadaId) return;
    await expect(api.updateOrderStatus(entregadaId, "cancelada")).rejects.toThrow("Transición inválida");
  });

  it("rechaza cancelada → planificada", async () => {
    if (!canceladaId) return;
    await expect(api.updateOrderStatus(canceladaId, "planificada")).rejects.toThrow("Transición inválida");
  });

  it("lanza error si orden no existe", async () => {
    await expect(api.updateOrderStatus("id-inexistente", "planificada")).rejects.toThrow("Orden no encontrada");
  });
});

describe("createOrder", () => {
  it("crea una orden en estado borrador", async () => {
    const prevCount = orders.length;
    const order = await api.createOrder({
      customerId: "c1", customerName: "Empresa Test S.A.",
      originAddress: "Av. Industrial 100", originCity: "Santiago",
      destinationAddress: "Calle Norte 200", destinationCity: "Valparaíso",
      plannedDate: "2026-08-01",
      cargoDescription: "Pallet de prueba",
      weightKg: 5000, volumeM3: 12, units: 8,
      cost: { freight: 300000, tolls: 15000, fuel: 40000, other: 5000, total: 360000 },
    });
    expect(order.status).toBe("borrador");
    expect(order.code).toMatch(/^OT-2026-/);
    expect(orders.length).toBe(prevCount + 1);
    expect(order.activityLog).toHaveLength(1);
    expect(order.activityLog[0].action).toBe("Orden creada");
  });
});
