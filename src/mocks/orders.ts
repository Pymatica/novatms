import type { Order, OrderStatus, Stop } from "./types";
import { customers } from "./customers";
import { routes } from "./routes-geo";

const orderStatuses: OrderStatus[] = ["borrador","planificada","en_transito","entregada","cancelada"];
const cities = ["Santiago","Valparaíso","Concepción","La Serena","Temuco","Rancagua"];

function makeStops(routeIdx: number): Stop[] {
  const route = routes[routeIdx % routes.length];
  const [oLat, oLng] = route.path[0];
  const [dLat, dLng] = route.path[route.path.length - 1];
  return [
    { id: "s1", sequence: 1, type: "origen", address: "Centro de distribución", city: cities[routeIdx % cities.length], lat: oLat, lng: oLng, plannedAt: "2026-06-16T08:00:00Z" },
    { id: "s2", sequence: 2, type: "destino", address: "Bodega cliente", city: cities[(routeIdx + 1) % cities.length], lat: dLat, lng: dLng, plannedAt: "2026-06-16T16:00:00Z" },
  ];
}

export const orders: Order[] = Array.from({ length: 50 }, (_, i) => {
  const cust = customers[i % customers.length];
  const status = orderStatuses[i % orderStatuses.length];
  const freight = 250000 + (i % 8) * 45000;
  const tolls = 12000 + (i % 5) * 3000;
  const fuel = 80000 + (i % 6) * 15000;
  const other = 5000 * (i % 4);
  const stops = makeStops(i);
  return {
    id: `o${i + 1}`, code: `OT-2026-${String(i + 1).padStart(4, "0")}`,
    customerId: cust.id, customerName: cust.name, status,
    createdAt: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T10:00:00Z`,
    origin: stops[0].city, destination: stops[1].city, stops,
    cargo: { description: "Carga general paletizada", weightKg: 8000 + (i % 5) * 2000, volumeM3: 24 + (i % 6) * 4, units: 12 + (i % 8) },
    documents: [
      { id: "doc1", name: "Guía de despacho", type: "PDF", uploadedAt: "2026-06-15T09:00:00Z" },
      { id: "doc2", name: "Orden de compra", type: "PDF", uploadedAt: "2026-06-14T11:00:00Z" },
    ],
    cost: { freight, tolls, fuel, other, total: freight + tolls + fuel + other },
    branchId: `b${(i % 3) + 1}`,
  };
});
