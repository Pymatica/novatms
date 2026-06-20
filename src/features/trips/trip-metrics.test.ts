import { describe, it, expect } from "vitest";
import { delayLevel, stopAlertLevel, tripHealthScore, updatedEta, lastStopDuration } from "./trip-metrics";
import type { TripEvent } from "@/mocks/types";

describe("delayLevel", () => {
  it("normal cuando no hay retraso", () => expect(delayLevel(0)).toBe("normal"));
  it("normal con valor negativo", () => expect(delayLevel(-5)).toBe("normal"));
  it("leve hasta 30 minutos", () => {
    expect(delayLevel(1)).toBe("leve");
    expect(delayLevel(30)).toBe("leve");
  });
  it("crítico más de 30 minutos", () => {
    expect(delayLevel(31)).toBe("crítico");
    expect(delayLevel(180)).toBe("crítico");
  });
});

describe("stopAlertLevel", () => {
  it("ok para viaje completado aunque lleve mucho tiempo", () => {
    expect(stopAlertLevel(200, "completado")).toBe("ok");
  });
  it("ok cuando no hay datos de parada", () => {
    expect(stopAlertLevel(undefined, "en_curso")).toBe("ok");
    expect(stopAlertLevel(0, "en_curso")).toBe("ok");
  });
  it("alerta entre 45 y 119 minutos", () => {
    expect(stopAlertLevel(45, "en_curso")).toBe("alerta");
    expect(stopAlertLevel(119, "retrasado")).toBe("alerta");
  });
  it("crítico a partir de 120 minutos", () => {
    expect(stopAlertLevel(120, "en_curso")).toBe("crítico");
    expect(stopAlertLevel(240, "retrasado")).toBe("crítico");
  });
});

describe("tripHealthScore", () => {
  const base = { delayMinutes: 0, stoppedSinceMinutes: 0, incidentCount: 0, status: "en_curso" as const };

  it("100 sin problemas", () => expect(tripHealthScore(base)).toBe(100));

  it("descuenta por retraso leve", () => {
    expect(tripHealthScore({ ...base, delayMinutes: 15 })).toBe(92);
  });

  it("descuenta más por retraso mayor a 30 min", () => {
    expect(tripHealthScore({ ...base, delayMinutes: 60 })).toBe(80);
  });

  it("descuenta aún más por retraso crítico (>120min)", () => {
    expect(tripHealthScore({ ...base, delayMinutes: 150 })).toBe(65);
  });

  it("descuenta por parada prolongada", () => {
    expect(tripHealthScore({ ...base, stoppedSinceMinutes: 60 })).toBe(88);
    expect(tripHealthScore({ ...base, stoppedSinceMinutes: 130 })).toBe(75);
  });

  it("descuenta 15 por incidente", () => {
    expect(tripHealthScore({ ...base, incidentCount: 1 })).toBe(85);
    expect(tripHealthScore({ ...base, incidentCount: 2 })).toBe(70);
  });

  it("nunca baja de 0", () => {
    expect(tripHealthScore({ delayMinutes: 200, stoppedSinceMinutes: 200, incidentCount: 10, status: "retrasado" })).toBe(0);
  });

  it("completado sin incidentes = 100", () => {
    expect(tripHealthScore({ ...base, status: "completado" })).toBe(100);
  });

  it("completado con incidente = 75", () => {
    expect(tripHealthScore({ ...base, status: "completado", incidentCount: 1 })).toBe(75);
  });
});

describe("updatedEta", () => {
  it("suma delay al eta base", () => {
    expect(updatedEta({ etaMinutes: 120, delayMinutes: 30 })).toBe(150);
  });
  it("sin delay devuelve eta base", () => {
    expect(updatedEta({ etaMinutes: 90, delayMinutes: 0 })).toBe(90);
  });
});

describe("lastStopDuration", () => {
  const t = (min: number): string => new Date(Date.UTC(2026, 5, 17, 8, 0, 0) + min * 60_000).toISOString();

  it("null si no hay paradas", () => {
    const events: TripEvent[] = [{ id: "e1", type: "salida_origen", timestamp: t(0), auto: true }];
    expect(lastStopDuration(events)).toBeNull();
  });

  it("null si la última parada no tiene reanudación posterior", () => {
    const events: TripEvent[] = [
      { id: "e1", type: "salida_origen", timestamp: t(0), auto: true },
      { id: "e2", type: "parada", timestamp: t(60), auto: true },
    ];
    expect(lastStopDuration(events)).toBeNull();
  });

  it("calcula duración de la parada correctamente", () => {
    const events: TripEvent[] = [
      { id: "e1", type: "parada",       timestamp: t(60),  auto: true },
      { id: "e2", type: "reanudacion",  timestamp: t(85),  auto: true },
    ];
    expect(lastStopDuration(events)).toBe(25);
  });
});
