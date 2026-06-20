import type { GeoRoute } from "./types";

export const routes: GeoRoute[] = [
  { id: "r1", name: "Santiago → Valparaíso", path: [
    [-33.4489, -70.6693], [-33.36, -70.95], [-33.25, -71.20], [-33.0472, -71.6127],
  ]},
  { id: "r2", name: "Santiago → Concepción", path: [
    [-33.4489, -70.6693], [-34.17, -70.74], [-35.43, -71.65], [-36.6066, -72.1034], [-36.8201, -73.0444],
  ]},
  { id: "r3", name: "Valparaíso → La Serena", path: [
    [-33.0472, -71.6127], [-32.0, -71.5], [-30.6, -71.3], [-29.9027, -71.2519],
  ]},
];

// Resuelve la geometría de un viaje: usa la ruta definida si existe, si no
// dibuja la línea entre las paradas del propio viaje. Antes caía a routes[0]
// ("Santiago → Valparaíso"), mostrando la ruta equivocada en todos los viajes
// (routeId viene null en datos reales).
export function tripRoute(trip: {
  routeId: string | null;
  originCity: string;
  destinationCity: string;
  stops: { lat: number; lng: number }[];
}): GeoRoute {
  const known = routes.find((r) => r.id === trip.routeId);
  if (known) return known;
  const path = trip.stops.map((s) => [s.lat, s.lng] as [number, number]);
  return path.length >= 2
    ? { id: "stops", name: `${trip.originCity} → ${trip.destinationCity}`, path }
    : routes[0];
}

// Interpola una posición a lo largo de una ruta dado progress 0..1
export function positionAt(route: GeoRoute, progress: number): [number, number] {
  const pts = route.path;
  if (progress <= 0) return pts[0];
  if (progress >= 1) return pts[pts.length - 1];
  const total = pts.length - 1;
  const seg = Math.min(Math.floor(progress * total), total - 1);
  const segProgress = progress * total - seg;
  const [aLat, aLng] = pts[seg];
  const [bLat, bLng] = pts[seg + 1];
  return [aLat + (bLat - aLat) * segProgress, aLng + (bLng - aLng) * segProgress];
}
