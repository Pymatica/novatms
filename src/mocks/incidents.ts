import type { Incident, IncidentSeverity, Alert } from "./types";
import { trips } from "./trips";
const sev: IncidentSeverity[] = ["baja","media","alta","critica"];
const types = ["Retraso en ruta","Falla mecánica","Documento faltante","Desvío de ruta","Carga dañada"];
export const incidents: Incident[] = trips.slice(0, 8).map((t, i) => ({
  id: `inc${i + 1}`, tripId: t.id, type: types[i % types.length], severity: sev[i % sev.length],
  description: `${types[i % types.length]} en viaje ${t.code}`,
  createdAt: `2026-06-16T${String(8 + i).padStart(2, "0")}:30:00Z`, resolved: i % 3 === 0,
}));
export const alerts: Alert[] = incidents.filter((i) => !i.resolved).map((i) => ({
  id: `al-${i.id}`, severity: i.severity, message: i.description, createdAt: i.createdAt,
}));
