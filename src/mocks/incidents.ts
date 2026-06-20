import type { Incident, IncidentSeverity, Alert } from "./types";
import { trips } from "./trips";
import { routes } from "./routes-geo";

const SEV: IncidentSeverity[] = ["baja", "media", "alta", "critica"];

export const INCIDENT_TYPES = [
  "Retraso en ruta",
  "Falla mecánica",
  "Documento faltante",
  "Desvío de ruta",
  "Carga dañada",
  "Accidente de tránsito",
  "Problema de comunicación",
  "Condiciones climáticas adversas",
  "Robo o hurto",
  "Falla de refrigeración",
];

const REPORTERS = ["Carlos Muñoz", "Ana Vega", "Sistema GPS", "Pedro Reyes", "Control Tráfico"];

function routeNameFor(routeId: string) {
  return routes.find((r) => r.id === routeId)?.name ?? "Ruta desconocida";
}

function isoOffset(baseMs: number, hoursBack: number): string {
  return new Date(baseMs - hoursBack * 3_600_000).toISOString();
}

const BASE_MS = new Date("2026-06-17T10:00:00Z").getTime();

export const incidents: Incident[] = trips.slice(0, 20).map((t, i) => {
  const sev = SEV[i % SEV.length];
  const type = INCIDENT_TYPES[i % INCIDENT_TYPES.length];
  const createdAt = isoOffset(BASE_MS, 20 - i * 0.9);
  const isResolved = i % 3 === 0;
  const routeName = routeNameFor(t.routeId);

  return {
    id: `inc${i + 1}`,
    tripId: t.id,
    type,
    severity: sev,
    description: `${type} detectado en viaje ${t.code}. ${
      sev === "critica" ? "Requiere intervención inmediata." :
      sev === "alta"    ? "Se requiere atención urgente." :
      sev === "media"   ? "Monitorear evolución." : "Sin impacto operativo mayor."
    }`,
    createdAt,
    resolved: isResolved,
    resolvedAt: isResolved ? isoOffset(BASE_MS, 20 - i * 0.9 - 1.5) : undefined,
    resolvedBy: isResolved ? REPORTERS[(i + 2) % REPORTERS.length] : undefined,
    resolutionNote: isResolved ? "Situación controlada. Viaje continuó sin mayores novedades." : undefined,
    reportedBy: REPORTERS[i % REPORTERS.length],
    vehiclePlate: t.vehiclePlate,
    driverName: t.driverName,
    routeName,
  };
});

export const alerts: Alert[] = incidents
  .filter((i) => !i.resolved)
  .map((i) => ({
    id: `al-${i.id}`,
    severity: i.severity,
    message: i.description,
    createdAt: i.createdAt,
  }));
