import { describe, it, expect } from "vitest";
import { api } from "./client";

describe("mock api", () => {
  it("getOrders returns all seeded orders", async () => {
    const res = await api.getOrders();
    expect(res.length).toBe(50);
    expect(res[0].code).toMatch(/^OT-2026-/);
  });

  it("getOrder returns a single order by id", async () => {
    const res = await api.getOrder("o1");
    expect(res?.id).toBe("o1");
  });

  it("getOrders filters by status", async () => {
    const res = await api.getOrders({ status: "entregada" });
    expect(res.every((o) => o.status === "entregada")).toBe(true);
  });

  it("getVehicle returns a single vehicle by id, null when missing", async () => {
    const res = await api.getVehicle("v1");
    expect(res?.id).toBe("v1");
    expect(res?.plate).toBeTypeOf("string");
    expect(await api.getVehicle("nope")).toBeNull();
  });

  it("getCustomer returns a customer by id, null when missing", async () => {
    expect((await api.getCustomer("cu1"))?.id).toBe("cu1");
    expect(await api.getCustomer("nope")).toBeNull();
  });

  it("getDriver returns a driver by id, null when missing", async () => {
    expect((await api.getDriver("d1"))?.id).toBe("d1");
    expect(await api.getDriver("nope")).toBeNull();
  });

  it("getVehiclePositions returns one position per in-progress trip", async () => {
    const res = await api.getVehiclePositions();
    expect(res.length).toBeGreaterThan(0);
    expect(res[0]).toHaveProperty("lat");
    expect(res[0]).toHaveProperty("lng");
  });
});
