import { describe, it, expect } from "vitest";
import { tripRoute, routes } from "./routes-geo";

const stops = [
  { lat: -29.9027, lng: -71.2519, city: "La Serena" },
  { lat: -33.4489, lng: -70.6693, city: "Santiago" },
];

describe("tripRoute", () => {
  it("uses the defined route when routeId matches", () => {
    const r = tripRoute({ routeId: "r2", originCity: "x", destinationCity: "y", stops });
    expect(r.id).toBe("r2");
  });

  // Regression: routeId is null in real data → must follow the trip's own stops,
  // not silently fall back to routes[0] ("Santiago → Valparaíso").
  it("draws from the trip's stops when routeId is null", () => {
    const r = tripRoute({ routeId: null, originCity: "La Serena", destinationCity: "Santiago", stops });
    expect(r.name).toBe("La Serena → Santiago");
    expect(r.path).toEqual([[-29.9027, -71.2519], [-33.4489, -70.6693]]);
    expect(r.id).not.toBe(routes[0].id);
  });

  it("falls back to routes[0] only when stops are insufficient", () => {
    const r = tripRoute({ routeId: null, originCity: "x", destinationCity: "y", stops: stops.slice(0, 1) });
    expect(r).toBe(routes[0]);
  });
});
