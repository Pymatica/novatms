import type { Order, OrderStatus, Stop, ActivityEntry } from "./types";
import { customers } from "./customers";
import { routes } from "./routes-geo";
import { rates } from "./rates";

const orderStatuses: OrderStatus[] = ["borrador","planificada","en_transito","entregada","cancelada"];
const cities = ["Santiago","Valparaíso","Concepción","La Serena","Temuco","Rancagua"];

// Assignment pool — only filled for planificada/en_transito/entregada
const ASSIGNED = [
  { vehicleId: "v1", vehiclePlate: "BJKZ-14", driverId: "d1", driverName: "Carlos Muñoz" },
  { vehicleId: "v2", vehiclePlate: "CDLW-23", driverId: "d2", driverName: "Roberto Silva" },
  { vehicleId: "v3", vehiclePlate: "FPQT-87", driverId: "d3", driverName: "Miguel Vargas" },
];

function makeStops(routeIdx: number): Stop[] {
  const route = routes[routeIdx % routes.length];
  const [oLat, oLng] = route.path[0];
  const [dLat, dLng] = route.path[route.path.length - 1];
  return [
    { id: "s1", sequence: 1, type: "origen", address: "Centro de distribución", city: cities[routeIdx % cities.length], lat: oLat, lng: oLng, plannedAt: "2026-06-16T08:00:00Z" },
    { id: "s2", sequence: 2, type: "destino", address: "Bodega cliente", city: cities[(routeIdx + 1) % cities.length], lat: dLat, lng: dLng, plannedAt: "2026-06-16T16:00:00Z" },
  ];
}

function makeActivityLog(status: OrderStatus, createdAt: string): ActivityEntry[] {
  const log: ActivityEntry[] = [
    { id: "a0", timestamp: createdAt, user: "Admin", action: "Orden creada" },
  ];
  if (status === "cancelada") {
    log.push({ id: "a1", timestamp: createdAt, user: "Operador", action: "Estado cambiado a cancelada" });
  } else {
    const steps: OrderStatus[] = ["planificada","en_transito","entregada"];
    const idx = steps.indexOf(status);
    for (let i = 0; i <= idx; i++) {
      log.push({ id: `a${i + 1}`, timestamp: createdAt, user: "Operador", action: `Estado cambiado a ${steps[i]}` });
    }
  }
  return log;
}

export const orders: Order[] = Array.from({ length: 50 }, (_, i) => {
  const cust = customers[i % customers.length];
  const status = orderStatuses[i % orderStatuses.length];
  const freight = 250000 + (i % 8) * 45000;
  const tolls = 12000 + (i % 5) * 3000;
  const fuel = 80000 + (i % 6) * 15000;
  const other = 5000 * (i % 4);
  const stops = makeStops(i);
  const createdAt = `2026-06-${String((i % 15) + 1).padStart(2, "0")}T10:00:00Z`;

  const needsAssignment = status === "planificada" || status === "en_transito" || status === "entregada";
  const assignment = needsAssignment ? ASSIGNED[i % ASSIGNED.length] : {};

  return {
    id: `o${i + 1}`,
    code: `OT-2026-${String(i + 1).padStart(4, "0")}`,
    customerId: cust.id,
    customerName: cust.name,
    status,
    createdAt,
    origin: stops[0].city,
    destination: stops[1].city,
    stops,
    cargo: { description: "Carga general paletizada", weightKg: 8000 + (i % 5) * 2000, volumeM3: 24 + (i % 6) * 4, units: 12 + (i % 8) },
    documents: [
      { id: "doc1", name: "Guía de despacho", type: "PDF", uploadedAt: "2026-06-15T09:00:00Z" },
      { id: "doc2", name: "Orden de compra", type: "PDF", uploadedAt: "2026-06-14T11:00:00Z" },
    ],
    cost: { freight, tolls, fuel, other, total: freight + tolls + fuel + other },
    branchId: `b${(i % 3) + 1}`,
    rateId: rates[i % rates.length].id,
    tripIds: [],
    ...assignment,
    activityLog: makeActivityLog(status, createdAt),
  };
});
