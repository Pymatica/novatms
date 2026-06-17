export type LatLng = [number, number];

// Distancia en km entre dos coordenadas (fórmula de Haversine).
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Distancia total recorriendo una secuencia de coordenadas en orden.
export function pathDistanceKm(path: LatLng[]): number {
  let d = 0;
  for (let i = 1; i < path.length; i++) d += haversineKm(path[i - 1], path[i]);
  return d;
}

// Reordena los índices de `stops` por vecino más cercano partiendo de `depot`.
// Devuelve una permutación de [0..stops.length-1].
export function nearestNeighborOrder(depot: LatLng, stops: LatLng[]): number[] {
  const remaining = stops.map((_, i) => i);
  const order: number[] = [];
  let current = depot;
  while (remaining.length) {
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < remaining.length; k++) {
      const d = haversineKm(current, stops[remaining[k]]);
      if (d < bestD) { bestD = d; best = k; }
    }
    const idx = remaining.splice(best, 1)[0];
    order.push(idx);
    current = stops[idx];
  }
  return order;
}
