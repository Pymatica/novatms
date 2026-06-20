import { describe, it, expect } from "vitest";
import {
  slaRiskScore, riskLevel, operationalStatus, fleetUtilization, planAttainment,
} from "./control-tower-metrics";

describe("slaRiskScore", () => {
  it("un viaje en curso con ETA corta y sin incidencias tiene riesgo bajo", () => {
    const score = slaRiskScore({ status: "en_curso", progress: 80, etaMinutes: 20, incidentCount: 0 });
    expect(score).toBeLessThan(30);
  });

  it("un viaje retrasado con ETA larga e incidencias tiene riesgo alto", () => {
    const score = slaRiskScore({ status: "retrasado", progress: 30, etaMinutes: 150, incidentCount: 1 });
    expect(score).toBeGreaterThanOrEqual(60);
  });

  it("el estado retrasado aporta 50 puntos base", () => {
    const sinRetraso = slaRiskScore({ status: "en_curso", progress: 50, etaMinutes: 0, incidentCount: 0 });
    const conRetraso = slaRiskScore({ status: "retrasado", progress: 50, etaMinutes: 0, incidentCount: 0 });
    expect(conRetraso - sinRetraso).toBe(50);
  });

  it("satura en 100 como máximo", () => {
    const score = slaRiskScore({ status: "retrasado", progress: 0, etaMinutes: 999, incidentCount: 10 });
    expect(score).toBeLessThanOrEqual(100);
  });

  it("las incidencias suman riesgo hasta un tope de 20", () => {
    const base = slaRiskScore({ status: "en_curso", progress: 50, etaMinutes: 0, incidentCount: 0 });
    const conInc = slaRiskScore({ status: "en_curso", progress: 50, etaMinutes: 0, incidentCount: 5 });
    expect(conInc - base).toBe(20);
  });

  it("ETA negativa no aporta riesgo (clamp a 0)", () => {
    const score = slaRiskScore({ status: "en_curso", progress: 100, etaMinutes: -50, incidentCount: 0 });
    expect(score).toBe(0);
  });
});

describe("riskLevel", () => {
  it("clasifica >= 60 como alto", () => expect(riskLevel(60)).toBe("alto"));
  it("clasifica 30-59 como medio", () => expect(riskLevel(45)).toBe("medio"));
  it("clasifica < 30 como bajo", () => expect(riskLevel(10)).toBe("bajo"));
});

describe("operationalStatus", () => {
  it("es crítico cuando hay incidencias críticas", () => {
    const r = operationalStatus({ delayedCount: 0, criticalIncidents: 1, highRiskCount: 0, otifValue: 95, otifTarget: 95 });
    expect(r.level).toBe("critico");
  });

  it("es crítico con 3 o más retrasados", () => {
    const r = operationalStatus({ delayedCount: 3, criticalIncidents: 0, highRiskCount: 0, otifValue: 95, otifTarget: 95 });
    expect(r.level).toBe("critico");
  });

  it("es alerta con retrasos menores", () => {
    const r = operationalStatus({ delayedCount: 1, criticalIncidents: 0, highRiskCount: 1, otifValue: 95, otifTarget: 95 });
    expect(r.level).toBe("alerta");
  });

  it("es alerta cuando OTIF está bajo objetivo sin otros problemas", () => {
    const r = operationalStatus({ delayedCount: 0, criticalIncidents: 0, highRiskCount: 0, otifValue: 90, otifTarget: 95 });
    expect(r.level).toBe("alerta");
  });

  it("es normal sin señales adversas y OTIF en objetivo", () => {
    const r = operationalStatus({ delayedCount: 0, criticalIncidents: 0, highRiskCount: 0, otifValue: 96, otifTarget: 95 });
    expect(r.level).toBe("normal");
  });
});

describe("fleetUtilization", () => {
  it("calcula el porcentaje de utilización (en ruta / total)", () => {
    const u = fleetUtilization([
      { status: "en_ruta" }, { status: "en_ruta" },
      { status: "disponible" }, { status: "mantenimiento" },
    ]);
    expect(u.total).toBe(4);
    expect(u.enRuta).toBe(2);
    expect(u.utilizationPct).toBe(50);
  });

  it("maneja flota vacía sin dividir por cero", () => {
    const u = fleetUtilization([]);
    expect(u.utilizationPct).toBe(0);
    expect(u.total).toBe(0);
  });
});

describe("planAttainment", () => {
  it("calcula cumplimiento del plan", () => {
    expect(planAttainment(45, 50)).toBe(90);
  });
  it("maneja plan en cero", () => {
    expect(planAttainment(0, 0)).toBe(0);
  });
  it("puede superar 100% (sobrecumplimiento)", () => {
    expect(planAttainment(55, 50)).toBe(110);
  });
});
