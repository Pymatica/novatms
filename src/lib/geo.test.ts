import { describe, it, expect } from "vitest";
import { haversineKm, pathDistanceKm, nearestNeighborOrder, twoOptImprove, routeMetrics, type LatLng } from "./geo";
import { depot, deliveryStops } from "@/mocks/delivery-scenario";

const STGO: LatLng = [-33.4489, -70.6693];
const VALPO: LatLng = [-33.0472, -71.6127];

describe("haversineKm", () => {
  it("aproxima la distancia Santiago–Valparaíso (~100 km)", () => {
    const d = haversineKm(STGO, VALPO);
    expect(d).toBeGreaterThan(90);
    expect(d).toBeLessThan(130);
  });

  it("distancia de un punto a sí mismo es 0", () => {
    expect(haversineKm(STGO, STGO)).toBeCloseTo(0, 5);
  });

  it("es simétrica: d(A,B) === d(B,A)", () => {
    expect(haversineKm(STGO, VALPO)).toBeCloseTo(haversineKm(VALPO, STGO), 10);
  });
});

describe("pathDistanceKm", () => {
  it("suma los tramos consecutivos", () => {
    const total = pathDistanceKm([STGO, VALPO, STGO]);
    expect(total).toBeCloseTo(haversineKm(STGO, VALPO) * 2, 5);
  });

  it("retorna 0 con un único punto", () => {
    expect(pathDistanceKm([STGO])).toBe(0);
  });
});

describe("nearestNeighborOrder", () => {
  it("visita todas las paradas exactamente una vez", () => {
    const stops: LatLng[] = [[0, 3], [0, 1], [0, 2]];
    const order = nearestNeighborOrder([0, 0], stops);
    expect([...order].sort()).toEqual([0, 1, 2]);
  });

  it("empieza por la parada más cercana al depósito", () => {
    const depot: LatLng = [0, 0];
    const stops: LatLng[] = [[0, 3], [0, 1], [0, 2]]; // index 1 is closest
    const order = nearestNeighborOrder(depot, stops);
    expect(order[0]).toBe(1);
    expect(order).toEqual([1, 2, 0]);
  });

  it("reduce la distancia vs orden original en el escenario RM", () => {
    const stops = deliveryStops.map((s) => s.coord);
    const original = pathDistanceKm([depot.coord, ...stops, depot.coord]);
    const order = nearestNeighborOrder(depot.coord, stops);
    const optimized = pathDistanceKm([depot.coord, ...order.map((i) => stops[i]), depot.coord]);
    expect(optimized).toBeLessThan(original);
  });
});

describe("twoOptImprove", () => {
  const stops = deliveryStops.map((s) => s.coord);
  const route = (order: number[]) => pathDistanceKm([depot.coord, ...order.map((i) => stops[i]), depot.coord]);

  it("produce distancia ≤ vecino más cercano", () => {
    const nnOrder = nearestNeighborOrder(depot.coord, stops);
    const twOrder = twoOptImprove(depot.coord, stops);
    expect(route(twOrder)).toBeLessThanOrEqual(route(nnOrder) + 0.01);
  });

  it("visita todas las paradas exactamente una vez", () => {
    const order = twoOptImprove(depot.coord, stops);
    expect([...order].sort((a, b) => a - b)).toEqual(stops.map((_, i) => i));
  });

  it("maneja 1 parada (caso trivial)", () => {
    const order = twoOptImprove(depot.coord, [stops[0]]);
    expect(order).toEqual([0]);
  });

  it("maneja 2 paradas (sin swaps posibles)", () => {
    const order = twoOptImprove(depot.coord, stops.slice(0, 2));
    expect(order).toHaveLength(2);
  });

  it("mejora o iguala al NN en escenario RM (nunca empeora)", () => {
    const nnDist = pathDistanceKm([depot.coord, ...nearestNeighborOrder(depot.coord, stops).map((i) => stops[i]), depot.coord]);
    const twDist = pathDistanceKm([depot.coord, ...twoOptImprove(depot.coord, stops).map((i) => stops[i]), depot.coord]);
    expect(twDist).toBeLessThanOrEqual(nnDist + 0.001);
  });
});

describe("routeMetrics", () => {
  it("calcula combustible proporcional a la distancia", () => {
    const m50 = routeMetrics(50, 5);
    const m100 = routeMetrics(100, 5);
    expect(m100.fuelL).toBeCloseTo(m50.fuelL * 2, 1);
    expect(m100.fuelCost).toBeCloseTo(m50.fuelCost * 2, 0);
  });

  it("incluye tiempo de paradas en totalMinutes", () => {
    const m = routeMetrics(60, 3); // 60km + 3 paradas × 20min
    const driveMin = Math.round((60 / 60) * 60); // 60 min
    const stopMin = 3 * 20; // 60 min
    expect(m.totalMinutes).toBe(driveMin + stopMin);
  });

  it("CO₂ es positivo y proporcional a la distancia", () => {
    const m = routeMetrics(100, 0);
    expect(m.co2Kg).toBeGreaterThan(0);
    expect(routeMetrics(200, 0).co2Kg).toBeCloseTo(m.co2Kg * 2, 0);
  });
});
