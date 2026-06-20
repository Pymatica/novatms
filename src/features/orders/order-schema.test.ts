import { describe, it, expect } from "vitest";
import { orderSchema } from "./order-schema";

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
