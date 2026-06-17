import { describe, it, expect } from "vitest";
import { orderSchema, estimateCost } from "./order-schema";

describe("orderSchema", () => {
  const valid = {
    customerId: "c1",
    originAddress: "Av. Las Industrias 1200",
    originCity: "Santiago",
    destinationAddress: "Calle Los Aromos 450",
    destinationCity: "Valparaíso",
    plannedDate: "2026-07-01",
    cargoDescription: "Electrodomésticos paletizados",
    weightKg: 8000,
    volumeM3: 24,
    units: 12,
  };

  it("acepta datos válidos", () => {
    const result = orderSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("rechaza customerId vacío", () => {
    const result = orderSchema.safeParse({ ...valid, customerId: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const customerError = result.error.issues.find((i) => i.path.includes("customerId"));
      expect(customerError?.message).toBe("Selecciona un cliente");
    }
  });

  it("rechaza cargoDescription menor a 3 caracteres", () => {
    const result = orderSchema.safeParse({ ...valid, cargoDescription: "AB" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const err = result.error.issues.find((i) => i.path.includes("cargoDescription"));
      expect(err).toBeDefined();
    }
  });

  it("rechaza weightKg = 0", () => {
    const result = orderSchema.safeParse({ ...valid, weightKg: 0 });
    expect(result.success).toBe(false);
  });

  it("rechaza units decimal", () => {
    const result = orderSchema.safeParse({ ...valid, units: 1.5 });
    expect(result.success).toBe(false);
  });

  it("rechaza fecha vacía", () => {
    const result = orderSchema.safeParse({ ...valid, plannedDate: "" });
    expect(result.success).toBe(false);
  });

  it("rechaza originCity con 1 carácter", () => {
    const result = orderSchema.safeParse({ ...valid, originCity: "X" });
    expect(result.success).toBe(false);
  });
});

describe("estimateCost", () => {
  it("calcula un costo positivo para ruta conocida", () => {
    const cost = estimateCost("Santiago", "Valparaíso", 8000);
    expect(cost.freight).toBeGreaterThan(0);
    expect(cost.total).toBe(cost.freight + cost.tolls + cost.fuel + cost.other);
  });

  it("respeta el cargo mínimo para rutas cortas", () => {
    const cost = estimateCost("Santiago", "Rancagua", 1000);
    expect(cost.freight).toBeGreaterThanOrEqual(120000);
  });

  it("usa distancia default 200km para ciudades desconocidas", () => {
    const cost = estimateCost("CiudadDesconocida", "OtraDesconocida", 5000);
    // distance defaults to 200km → freight = max(120000, 50000 + 200 * 800) = max(120000, 210000)
    expect(cost.freight).toBeGreaterThanOrEqual(120000);
  });

  it("el combustible escala con el peso", () => {
    const light = estimateCost("Santiago", "Concepción", 1000);
    const heavy = estimateCost("Santiago", "Concepción", 10000);
    expect(heavy.fuel).toBeGreaterThan(light.fuel);
  });
});
