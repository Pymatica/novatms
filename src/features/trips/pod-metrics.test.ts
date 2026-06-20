import { describe, it, expect } from "vitest";
import { podCompleteness, unitFillRate, podConformityRate, podPendingCount } from "./pod-metrics";
import type { PodDocument } from "@/mocks/types";

const base: PodDocument = {
  id: "pod-1", tripId: "t1", orderId: "o1",
  status: "conforme",
  receiverName: "Juan Test",
  receiverRut: "12.345.678-9",
  deliveredAt: "2026-06-10T14:00:00Z",
  signatureDataUrl: "data:image/png;base64,abc",
  photoUrls: ["/foto.jpg"],
  unitsDelivered: 10, unitsOrdered: 10,
  createdAt: "2026-06-10T14:05:00Z",
  createdBy: "Operador",
};

describe("podCompleteness", () => {
  it("100 con todos los campos", () => expect(podCompleteness(base)).toBe(100));

  it("sin firma descuenta 30", () => {
    expect(podCompleteness({ ...base, signatureDataUrl: undefined })).toBe(70);
  });

  it("sin foto descuenta 25", () => {
    expect(podCompleteness({ ...base, photoUrls: [] })).toBe(75);
  });

  it("sin receptor descuenta 25", () => {
    expect(podCompleteness({ ...base, receiverName: "" })).toBe(75);
  });

  it("mínimo: sólo fecha", () => {
    expect(podCompleteness({
      ...base, receiverName: "", signatureDataUrl: undefined, photoUrls: [],
    })).toBe(20);
  });
});

describe("unitFillRate", () => {
  it("100% cuando entrega completa", () => expect(unitFillRate(base)).toBe(100));

  it("80% para entrega parcial", () => {
    expect(unitFillRate({ ...base, unitsDelivered: 8, unitsOrdered: 10 })).toBe(80);
  });

  it("0% cuando rechazada", () => {
    expect(unitFillRate({ ...base, unitsDelivered: 0, unitsOrdered: 10 })).toBe(0);
  });

  it("100% si unitsOrdered es 0 (edge case)", () => {
    expect(unitFillRate({ ...base, unitsDelivered: 0, unitsOrdered: 0 })).toBe(100);
  });
});

describe("podConformityRate", () => {
  it("0 con array vacío", () => expect(podConformityRate([])).toBe(0));

  it("100% si todos conformes", () => {
    expect(podConformityRate([base, base])).toBe(100);
  });

  it("50% con un rechazado", () => {
    const rejected = { ...base, id: "pod-2", status: "rechazada" as const };
    expect(podConformityRate([base, rejected])).toBe(50);
  });

  it("cuenta parciales como conformes", () => {
    const partial = { ...base, id: "pod-3", status: "parcial" as const };
    expect(podConformityRate([base, partial])).toBe(100);
  });
});

describe("podPendingCount", () => {
  it("cuenta sólo pendientes", () => {
    const pending1 = { ...base, id: "p1", status: "pendiente" as const };
    const pending2 = { ...base, id: "p2", status: "pendiente" as const };
    expect(podPendingCount([base, pending1, pending2])).toBe(2);
  });
});
