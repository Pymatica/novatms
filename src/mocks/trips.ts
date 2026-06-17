import type { Trip, TripStatus, ActivityEntry } from "./types";
import { orders } from "./orders";
import { vehicles } from "./vehicles";
import { drivers } from "./drivers";
import { routes } from "./routes-geo";

const tripStatuses: TripStatus[] = ["programado", "en_curso", "retrasado", "completado"];

const ROUTE_KM: Record<string, number> = { r1: 120, r2: 520, r3: 345 };

function makeActivityLog(status: TripStatus, plannedAt: string): ActivityEntry[] {
  const log: ActivityEntry[] = [{ id: "ta0", timestamp: plannedAt, user: "Sistema", action: "Viaje creado" }];
  if (status === "en_curso" || status === "retrasado" || status === "completado") {
    log.push({ id: "ta1", timestamp: plannedAt, user: "Operador", action: "Viaje iniciado" });
  }
  if (status === "retrasado") {
    log.push({ id: "ta2", timestamp: plannedAt, user: "Sistema", action: "Marcado como retrasado" });
  }
  if (status === "completado") {
    log.push({ id: "ta2", timestamp: plannedAt, user: "Conductor", action: "Viaje completado exitosamente" });
  }
  return log;
}

const inTransit = orders.filter((o) => o.status === "en_transito" || o.status === "entregada");

export const trips: Trip[] = inTransit.slice(0, 25).map((order, i) => {
  const v = vehicles[i % vehicles.length];
  const d = drivers[i % drivers.length];
  const status = tripStatuses[i % tripStatuses.length];
  const progress = status === "completado" ? 100 : status === "programado" ? 0 : Math.min(20 + (i % 7) * 11, 99);
  const routeId = routes[i % routes.length].id;
  const distanceKm = ROUTE_KM[routeId] ?? 200;
  const remaining = distanceKm * (1 - progress / 100);
  const etaMinutes = status === "completado" ? 0 : Math.round(remaining / 80 * 60);
  const plannedAt = `2026-06-${String((i % 14) + 2).padStart(2, "0")}T06:00:00Z`;

  return {
    id: `t${i + 1}`,
    code: `VJ-2026-${String(i + 1).padStart(4, "0")}`,
    orderId: order.id,
    vehicleId: v.id,
    vehiclePlate: v.plate,
    driverId: d.id,
    driverName: d.name,
    status,
    progress,
    etaMinutes,
    routeId,
    stops: order.stops,
    plannedAt,
    startedAt: (status === "en_curso" || status === "retrasado" || status === "completado") ? plannedAt : undefined,
    completedAt: status === "completado" ? plannedAt : undefined,
    distanceKm,
    activityLog: makeActivityLog(status, plannedAt),
    notes: i % 4 === 0 ? [{ id: "tn0", timestamp: plannedAt, author: d.name, text: "Sin novedades al inicio del recorrido." }] : [],
    incidentCount: i % 5 === 0 ? 1 : 0,
  };
});
