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

  it("getInvoices returns invoices and filters by status", async () => {
    const all = await api.getInvoices();
    expect(all.length).toBeGreaterThan(0);
    expect(all[0].code).toMatch(/^FAC-2026-/);
    expect(all[0].total).toBe(all[0].net + all[0].iva);
    const paid = await api.getInvoices({ status: "pagada" });
    expect(paid.every((inv) => inv.status === "pagada")).toBe(true);
  });

  it("getInvoice returns an invoice by id, null when missing", async () => {
    expect((await api.getInvoice("f1"))?.id).toBe("f1");
    expect(await api.getInvoice("nope")).toBeNull();
  });

  it("fleet ops endpoints return records tied to vehicles", async () => {
    expect((await api.getMaintenance()).length).toBeGreaterThan(0);
    expect((await api.getFuelLoads())[0].total).toBeGreaterThan(0);
    expect((await api.getTires())[0]).toHaveProperty("treadMm");
    expect((await api.getTolls())[0].plate).toBeTypeOf("string");
  });

  it("getCarriers returns carriers and getCarrier resolves by id", async () => {
    expect((await api.getCarriers()).length).toBeGreaterThan(0);
    expect((await api.getCarrier("ca1"))?.id).toBe("ca1");
    expect(await api.getCarrier("nope")).toBeNull();
  });

  it("getRates and getContracts return seeded data resolvable by id", async () => {
    expect((await api.getRates())[0].code).toMatch(/^TAR-/);
    expect((await api.getRate("rt1"))?.id).toBe("rt1");
    expect((await api.getContracts())[0].code).toMatch(/^CON-2026-/);
    expect((await api.getContract("ct1"))?.rateIds.length).toBeGreaterThan(0);
    expect(await api.getContract("nope")).toBeNull();
  });

  it("getAudit returns audit log entries", async () => {
    const res = await api.getAudit();
    expect(res.length).toBe(30);
    expect(res[0]).toHaveProperty("user");
    expect(res[0]).toHaveProperty("timestamp");
  });

  it("getVehiclePositions returns one position per in-progress trip", async () => {
    const res = await api.getVehiclePositions();
    expect(res.length).toBeGreaterThan(0);
    expect(res[0]).toHaveProperty("lat");
    expect(res[0]).toHaveProperty("lng");
  });
});
