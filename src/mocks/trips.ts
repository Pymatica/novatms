import type { Trip, TripStatus } from "./types";
import { orders } from "./orders";
import { vehicles } from "./vehicles";
import { drivers } from "./drivers";
import { routes } from "./routes-geo";

const tripStatuses: TripStatus[] = ["programado","en_curso","retrasado","completado"];
const inTransit = orders.filter((o) => o.status === "en_transito" || o.status === "entregada");

export const trips: Trip[] = inTransit.slice(0, 25).map((order, i) => {
  const v = vehicles[i % vehicles.length];
  const d = drivers[i % drivers.length];
  const status = tripStatuses[i % tripStatuses.length];
  const progress = status === "completado" ? 100 : status === "programado" ? 0 : 20 + (i % 7) * 11;
  return {
    id: `t${i + 1}`, code: `VJ-2026-${String(i + 1).padStart(4, "0")}`,
    orderId: order.id, vehicleId: v.id, vehiclePlate: v.plate,
    driverId: d.id, driverName: d.name, status, progress: Math.min(progress, 100),
    etaMinutes: status === "completado" ? 0 : 30 + (i % 10) * 15,
    routeId: routes[i % routes.length].id, stops: order.stops,
  };
});
