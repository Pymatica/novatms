import { describe, it, expect } from "vitest";
import { chargeBreakdown, rateValidityStatus, daysUntilExpiry, priceRange, standardCharge } from "./rate-metrics";
import type { Rate } from "@/mocks/types";

const BASE_RATE: Rate = {
  id: "rt1", code: "TAR-001", origin: "Santiago", destination: "Valparaíso",
  distanceKm: 120, category: "regional",
  vehicleType: "Camión",
  pricePerKm: 820, baseFee: 45000, minCharge: 120000,
  tollSurchargePercentage: 8, fuelSurchargePercentage: 5,
  validFrom: "2026-01-01", validTo: "2026-12-31", active: true,
};

const NOW = new Date("2026-06-17T00:00:00Z");

describe("chargeBreakdown", () => {
  it("calcula flete sin mínimo aplicado para distancias largas", () => {
    const bd = chargeBreakdown(BASE_RATE, 200);
    expect(bd.base).toBe(45000);
    expect(bd.perKm).toBe(820 * 200);
    expect(bd.freight).toBe(45000 + 820 * 200); // 209000 > minCharge
    expect(bd.minApplied).toBe(false);
  });

  it("aplica cargo mínimo cuando el cálculo es menor", () => {
    const bd = chargeBreakdown(BASE_RATE, 10); // base + 8200 = 53200 < 120000
    expect(bd.freight).toBe(120000);
    expect(bd.minApplied).toBe(true);
  });

  it("calcula recargos como porcentaje del flete", () => {
    const bd = chargeBreakdown(BASE_RATE, 200);
    expect(bd.tollSurcharge).toBe(Math.round(bd.freight * 8 / 100));
    expect(bd.fuelSurcharge).toBe(Math.round(bd.freight * 5 / 100));
    expect(bd.total).toBe(bd.freight + bd.tollSurcharge + bd.fuelSurcharge);
  });

  it("total con mínimo incluye recargos sobre el mínimo", () => {
    const bd = chargeBreakdown(BASE_RATE, 10);
    expect(bd.tollSurcharge).toBe(Math.round(120000 * 8 / 100));
    expect(bd.total).toBe(120000 + bd.tollSurcharge + bd.fuelSurcharge);
  });

  it("distancia cero cobra solo mínimo", () => {
    const bd = chargeBreakdown(BASE_RATE, 0);
    expect(bd.freight).toBe(120000);
    expect(bd.minApplied).toBe(true);
  });
});

describe("rateValidityStatus", () => {
  it("vigente cuando falta más de 30 días y está activa", () => {
    expect(rateValidityStatus(BASE_RATE, NOW)).toBe("vigente");
  });

  it("por_vencer cuando faltan ≤30 días", () => {
    const rate = { ...BASE_RATE, validTo: "2026-07-10" }; // 23 días desde NOW
    expect(rateValidityStatus(rate, NOW)).toBe("por_vencer");
  });

  it("vencida cuando la fecha ya pasó", () => {
    const rate = { ...BASE_RATE, validTo: "2026-05-01" };
    expect(rateValidityStatus(rate, NOW)).toBe("vencida");
  });

  it("vencida cuando active=false sin importar la fecha", () => {
    const rate = { ...BASE_RATE, active: false };
    expect(rateValidityStatus(rate, NOW)).toBe("vencida");
  });
});

describe("daysUntilExpiry", () => {
  it("calcula días positivos hacia el futuro", () => {
    const days = daysUntilExpiry("2026-07-17", NOW);
    expect(days).toBe(30);
  });

  it("calcula días negativos para fechas pasadas", () => {
    const days = daysUntilExpiry("2026-06-07", NOW);
    expect(days).toBe(-10);
  });
});

describe("priceRange", () => {
  it("devuelve ceros para lista vacía", () => {
    const r = priceRange([]);
    expect(r.minPerKm).toBe(0);
    expect(r.maxPerKm).toBe(0);
    expect(r.avgPerKm).toBe(0);
  });

  it("calcula min, max y promedio correctamente", () => {
    const rates = [
      { ...BASE_RATE, pricePerKm: 800 },
      { ...BASE_RATE, pricePerKm: 1000 },
      { ...BASE_RATE, pricePerKm: 1200 },
    ];
    const r = priceRange(rates);
    expect(r.minPerKm).toBe(800);
    expect(r.maxPerKm).toBe(1200);
    expect(r.avgPerKm).toBe(1000);
  });
});

describe("standardCharge", () => {
  it("usa distanceKm del rate como km estándar", () => {
    const bd = standardCharge(BASE_RATE); // distanceKm = 120
    expect(bd.perKm).toBe(820 * 120);
  });
});
