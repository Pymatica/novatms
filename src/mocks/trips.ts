import type { Trip, TripStatus, TripEvent, TripEventType, ActivityEntry } from "./types";
import { orders } from "./orders";
import { vehicles } from "./vehicles";
import { drivers } from "./drivers";
import { routes } from "./routes-geo";
import { carriers } from "./carriers";

const tripStatuses: TripStatus[] = ["programado", "en_curso", "retrasado", "completado"];

const ROUTE_KM: Record<string, number> = { r1: 120, r2: 520, r3: 345 };

function addMinutes(iso: string, min: number): string {
  return new Date(new Date(iso).getTime() + min * 60_000).toISOString();
}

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

function makeEvents(
  i: number,
  status: TripStatus,
  plannedAt: string,
  distanceKm: number,
  delayMinutes: number,
): TripEvent[] {
  const events: TripEvent[] = [];
  const ev = (id: string, type: TripEventType, offsetMin: number, note?: string, auto = true): TripEvent => ({
    id, type, timestamp: addMinutes(plannedAt, offsetMin),
    lat: undefined, lng: undefined,
    note, auto,
  });

  if (status === "programado") return [];

  // All active/completed trips start with salida
  const avgSpeed = 80; // km/h
  const totalMin = Math.round(distanceKm / avgSpeed * 60);

  events.push(ev(`ev${i}-0`, "salida_origen", 0));

  if (status === "en_curso" || status === "retrasado" || status === "completado") {
    // Mid-route stop for trips with even index
    if (i % 3 === 0) {
      const stopAt = Math.round(totalMin * 0.35);
      events.push(ev(`ev${i}-1`, "parada", stopAt, "Parada en área de servicio"));
      events.push(ev(`ev${i}-2`, "reanudacion", stopAt + 25));
    }

    if (status === "retrasado") {
      const delayAt = Math.round(totalMin * 0.6);
      events.push(ev(`ev${i}-3`, "retraso_detectado", delayAt,
        `Demora estimada ${delayMinutes} min — tráfico en ruta`, true));
      // Parada prolongada para algunos
      if (i % 4 === 0) {
        events.push(ev(`ev${i}-4`, "parada", delayAt + 10, "Parada no planificada", false));
      }
    }

    if (status === "completado") {
      events.push(ev(`ev${i}-9`, "llegada_destino", totalMin + delayMinutes));
    }

    // Operator note for some
    if (i % 6 === 0) {
      events.push(ev(`ev${i}-n`, "nota_operador", Math.round(totalMin * 0.5),
        "Contacto con cliente confirmado, recibe sin novedad.", false));
    }
  }

  return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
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

  const delayMinutes = status === "retrasado" ? 30 + (i % 5) * 20 : 0;
  const stoppedSince = status === "retrasado" && i % 4 === 0 ? 55 + (i % 3) * 20 : undefined;

  const events = makeEvents(i, status, plannedAt, distanceKm, delayMinutes);
  const lastEvent = events.length > 0 ? events[events.length - 1] : undefined;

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
    startedAt: status !== "programado" ? plannedAt : undefined,
    completedAt: status === "completado" ? addMinutes(plannedAt, Math.round(distanceKm / 80 * 60)) : undefined,
    distanceKm,
    activityLog: makeActivityLog(status, plannedAt),
    notes: i % 4 === 0 ? [{ id: "tn0", timestamp: plannedAt, author: d.name, text: "Sin novedades al inicio del recorrido." }] : [],
    incidentCount: i % 5 === 0 ? 1 : 0,
    carrierId: carriers[i % 6].id,
    carrierName: carriers[i % 6].name,
    events,
    lastEventAt: lastEvent?.timestamp,
    stoppedSinceMinutes: stoppedSince,
    delayMinutes: delayMinutes > 0 ? delayMinutes : undefined,
  };
});
