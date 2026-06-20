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

// Mejora la permutación del vecino más cercano con búsqueda local 2-opt.
// Intercambia pares de aristas si reducen la distancia total. O(n³) en peor caso,
// práctico para n ≤ 20 paradas. Devuelve permutación de [0..stops.length-1].
export function twoOptImprove(depot: LatLng, stops: LatLng[]): number[] {
  if (stops.length <= 2) return nearestNeighborOrder(depot, stops);
  let order = nearestNeighborOrder(depot, stops);
  const routeDist = (o: number[]) =>
    pathDistanceKm([depot, ...o.map((i) => stops[i]), depot]);
  let improved = true;
  while (improved) {
    improved = false;
    outer:
    for (let i = 0; i < order.length - 1; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const candidate = [
          ...order.slice(0, i + 1),
          ...order.slice(i + 1, j + 1).reverse(),
          ...order.slice(j + 1),
        ];
        if (routeDist(candidate) < routeDist(order) - 0.001) {
          order = candidate;
          improved = true;
          break outer;
        }
      }
    }
  }
  return order;
}

// Métricas estimadas de operación para una ruta de reparto urbano.
// Basado en camión de 30t: 40L/100km, diesel $1.200/L, CO₂ 1.06 kg/km.
export function routeMetrics(distKm: number, stopCount: number) {
  const fuelL = distKm * 0.40;
  const fuelCost = Math.round(fuelL * 1200);
  const co2Kg = Math.round(distKm * 1.06);
  const driveHours = distKm / 60;
  const stopHours = (stopCount * 20) / 60;
  const totalMinutes = Math.round((driveHours + stopHours) * 60);
  return { fuelL: Math.round(fuelL * 10) / 10, fuelCost, co2Kg, totalMinutes };
}
