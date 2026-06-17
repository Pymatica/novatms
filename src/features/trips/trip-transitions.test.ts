import { describe, it, expect } from "vitest";
import { trips } from "@/mocks/trips";
import { api } from "@/lib/api/client";

function findByStatus(status: string) {
  return trips.find((t) => t.status === status);
}

describe("updateTripStatus — transiciones válidas", () => {
  it("programado → en_curso", async () => {
    const t = findByStatus("programado");
    if (!t) return;
    const updated = await api.updateTripStatus(t.id, "en_curso");
    expect(updated.status).toBe("en_curso");
    expect(updated.startedAt).toBeDefined();
    expect(updated.activityLog.at(-1)?.action).toBe("Viaje iniciado");
    // reset
    t.status = "programado"; t.startedAt = undefined;
    t.activityLog.pop();
  });

  it("en_curso → retrasado", async () => {
    const t = findByStatus("en_curso");
    if (!t) return;
    const updated = await api.updateTripStatus(t.id, "retrasado");
    expect(updated.status).toBe("retrasado");
    // reset
    t.status = "en_curso"; t.activityLog.pop();
  });

  it("en_curso → completado fija progress=100 y etaMinutes=0", async () => {
    const t = trips.find((t) => t.status === "en_curso" && t.progress < 100);
    if (!t) return;
    const updated = await api.updateTripStatus(t.id, "completado");
    expect(updated.status).toBe("completado");
    expect(updated.progress).toBe(100);
    expect(updated.etaMinutes).toBe(0);
    expect(updated.completedAt).toBeDefined();
    // reset
    t.status = "en_curso"; t.progress = 50; t.etaMinutes = 60; t.completedAt = undefined;
    t.activityLog.pop();
  });

  it("retrasado → en_curso (reanudar)", async () => {
    const t = findByStatus("retrasado");
    if (!t) return;
    const updated = await api.updateTripStatus(t.id, "en_curso");
    expect(updated.status).toBe("en_curso");
    // reset
    t.status = "retrasado"; t.activityLog.pop();
  });
});

describe("updateTripStatus — transiciones inválidas", () => {
  it("rechaza programado → completado (salto)", async () => {
    const t = trips.find((t) => t.status === "programado");
    if (!t) return;
    await expect(api.updateTripStatus(t.id, "completado")).rejects.toThrow("Transición inválida");
  });

  it("rechaza completado → en_curso (estado final)", async () => {
    const t = findByStatus("completado");
    if (!t) return;
    await expect(api.updateTripStatus(t.id, "en_curso")).rejects.toThrow("Transición inválida");
  });

  it("rechaza id inexistente", async () => {
    await expect(api.updateTripStatus("t-fake", "en_curso")).rejects.toThrow("Viaje no encontrado");
  });
});

describe("updateTripProgress", () => {
  it("actualiza progress y recalcula ETA", async () => {
    const t = trips.find((t) => t.status === "en_curso");
    if (!t) return;
    const updated = await api.updateTripProgress(t.id, 75);
    expect(updated.progress).toBe(75);
    const expectedEta = Math.round(t.distanceKm * 0.25 / 80 * 60);
    expect(updated.etaMinutes).toBe(expectedEta);
    // reset
    t.progress = 50;
  });

  it("clampea progress a 0–100", async () => {
    const t = trips.find((t) => t.status === "en_curso");
    if (!t) return;
    const over = await api.updateTripProgress(t.id, 150);
    expect(over.progress).toBe(100);
    const under = await api.updateTripProgress(t.id, -10);
    expect(under.progress).toBe(0);
    t.progress = 50;
  });
});

describe("addTripNote", () => {
  it("agrega nota y entrada en activityLog", async () => {
    const t = trips.find((t) => t.status === "en_curso");
    if (!t) return;
    const noteBefore = t.notes.length;
    const logBefore = t.activityLog.length;
    await api.addTripNote(t.id, "Conductor Test", "Sin novedades en ruta");
    expect(t.notes.length).toBe(noteBefore + 1);
    expect(t.activityLog.length).toBe(logBefore + 1);
    t.notes.pop(); t.activityLog.pop();
  });
});

describe("reportTripIncident", () => {
  it("incrementa incidentCount del viaje", async () => {
    const t = trips.find((t) => t.status === "en_curso");
    if (!t) return;
    const before = t.incidentCount;
    await api.reportTripIncident(t.id, "Retraso en ruta", "baja", "Tráfico en autopista");
    expect(t.incidentCount).toBe(before + 1);
    t.incidentCount = before; t.activityLog.pop();
  });

  it("cambia viaje en_curso a retrasado ante incidencia crítica", async () => {
    const t = trips.find((t) => t.status === "en_curso");
    if (!t) return;
    await api.reportTripIncident(t.id, "Falla mecánica", "critica", "Falla de motor");
    expect(t.status).toBe("retrasado");
    // reset
    t.status = "en_curso"; t.incidentCount--; t.activityLog.pop(); t.activityLog.pop();
  });
});
