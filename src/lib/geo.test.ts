import { describe, it, expect } from "vitest";
import { haversineKm, pathDistanceKm, nearestNeighborOrder, type LatLng } from "./geo";

const STGO: LatLng = [-33.4489, -70.6693];
const VALPO: LatLng = [-33.0472, -71.6127];

describe("geo", () => {
  it("haversine approximates the Santiago–Valparaíso distance (~100 km)", () => {
    const d = haversineKm(STGO, VALPO);
    expect(d).toBeGreaterThan(90);
    expect(d).toBeLessThan(130);
  });

  it("pathDistanceKm sums consecutive legs", () => {
    const total = pathDistanceKm([STGO, VALPO, STGO]);
    expect(total).toBeCloseTo(haversineKm(STGO, VALPO) * 2, 5);
  });

  it("nearestNeighborOrder returns a permutation starting at the closest stop", () => {
    const depot: LatLng = [0, 0];
    const stops: LatLng[] = [[0, 3], [0, 1], [0, 2]]; // closest to depot is index 1
    const order = nearestNeighborOrder(depot, stops);
    expect([...order].sort()).toEqual([0, 1, 2]); // visits all once
    expect(order[0]).toBe(1); // nearest first
    expect(order).toEqual([1, 2, 0]); // then 2, then 3
  });
});
