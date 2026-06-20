import { describe, it, expect } from "vitest";
import {
  contractValidityStatus, daysUntilExpiry,
  slaStatus, estimatedPenalty, capUtilization, monthlyBurnRate,
} from "./contract-metrics";
import type { Contract } from "@/mocks/types";

const NOW = new Date("2026-06-17T00:00:00Z");

const BASE: Pick<Contract, "endDate" | "status"> = {
  endDate: "2027-06-01", status: "vigente",
};

describe("contractValidityStatus", () => {
  it("vigente cuando faltan más de 45 días y no es borrador", () => {
    expect(contractValidityStatus(BASE, NOW)).toBe("vigente");
  });

  it("por_vencer cuando faltan ≤45 días", () => {
    const c = { ...BASE, endDate: "2026-07-15" }; // 28 días
    expect(contractValidityStatus(c, NOW)).toBe("por_vencer");
  });

  it("vencido cuando la fecha ya pasó", () => {
    const c = { ...BASE, endDate: "2026-05-01" };
    expect(contractValidityStatus(c, NOW)).toBe("vencido");
  });

  it("borrador sin importar la fecha", () => {
    const c = { endDate: "2027-01-01", status: "borrador" as const };
    expect(contractValidityStatus(c, NOW)).toBe("borrador");
  });
});

describe("daysUntilExpiry", () => {
  it("positivo hacia el futuro", () => {
    expect(daysUntilExpiry("2026-07-17", NOW)).toBe(30);
  });

  it("negativo para fechas pasadas", () => {
    expect(daysUntilExpiry("2026-06-07", NOW)).toBe(-10);
  });
});

describe("slaStatus", () => {
  it("cumplido cuando actual >= target", () => {
    expect(slaStatus(95, 96)).toBe("cumplido");
    expect(slaStatus(95, 95)).toBe("cumplido");
  });

  it("en_riesgo cuando está dentro de 5 puntos por debajo del target", () => {
    expect(slaStatus(95, 91)).toBe("en_riesgo");
    expect(slaStatus(95, 90)).toBe("en_riesgo");
  });

  it("incumplido cuando cae más de 5 puntos por debajo", () => {
    expect(slaStatus(95, 89)).toBe("incumplido");
    expect(slaStatus(95, 50)).toBe("incumplido");
  });
});

describe("estimatedPenalty", () => {
  it("cero si no hay viajes completados", () => {
    expect(estimatedPenalty({ totalBilled: 1000000, penaltyPercentage: 5, delayedCount: 2, completedCount: 0 })).toBe(0);
  });

  it("cero si no hay atrasos", () => {
    expect(estimatedPenalty({ totalBilled: 1000000, penaltyPercentage: 5, delayedCount: 0, completedCount: 10 })).toBe(0);
  });

  it("calcula penalidad como porcentaje del monto atrasado", () => {
    // 2/10 retrasos → 20% del facturado atrasado → 1_000_000 * 0.2 * 0.05 = 10_000
    const p = estimatedPenalty({ totalBilled: 1_000_000, penaltyPercentage: 5, delayedCount: 2, completedCount: 10 });
    expect(p).toBe(10_000);
  });
});

describe("capUtilization", () => {
  it("0% para cap cero", () => {
    expect(capUtilization(500000, 0)).toBe(0);
  });

  it("calcula porcentaje de uso sobre el cap", () => {
    expect(capUtilization(500000, 1000000)).toBe(50);
  });

  it("no supera 999%", () => {
    expect(capUtilization(999999999, 1000)).toBe(999);
  });
});

describe("monthlyBurnRate", () => {
  it("divide el valor anual en 12", () => {
    expect(monthlyBurnRate(24_000_000)).toBe(2_000_000);
  });
});
