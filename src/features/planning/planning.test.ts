import { describe, it, expect, beforeEach } from "vitest";
import { orders } from "@/mocks/orders";
import { vehicles } from "@/mocks/vehicles";
import { drivers } from "@/mocks/drivers";
import { trips } from "@/mocks/trips";
import { api } from "@/lib/api/client";

const availableVehicleId = () => vehicles.find((v) => v.status === "disponible")?.id ?? "";
const availableDriverId = () => drivers.find((d) => d.status === "disponible")?.id ?? "";
const plannableOrderId = () => orders.find((o) => o.status === "planificada" && !o.tripId)?.id ?? "";

describe("getPlannableOrders", () => {
  it("retorna solo órdenes planificadas sin viaje asignado", async () => {
    const result = await api.getPlannableOrders();
    expect(result.every((o) => o.status === "planificada")).toBe(true);
    expect(result.every((o) => !o.tripId)).toBe(true);
  });

  it("no incluye órdenes en borrador ni en_transito", async () => {
    const result = await api.getPlannableOrders();
    expect(result.every((o) => o.status !== "borrador" && o.status !== "en_transito")).toBe(true);
  });
});

describe("createTripFromPlanning", () => {
  let orderId: string;
  let vehicleId: string;
  let driverId: string;
  let tripCountBefore: number;

  beforeEach(() => {
    orderId = plannableOrderId();
    vehicleId = availableVehicleId();
    driverId = availableDriverId();
    tripCountBefore = trips.length;
  });

  it("crea un viaje en estado programado", async () => {
    if (!orderId || !vehicleId || !driverId) return;
    const [trip] = await api.createTripFromPlanning([orderId], vehicleId, driverId);
    expect(trip.status).toBe("programado");
    expect(trip.code).toMatch(/^VJ-2026-/);
    expect(trip.vehicleId).toBe(vehicleId);
    expect(trip.driverId).toBe(driverId);
    expect(trip.orderId).toBe(orderId);
    expect(trips.length).toBe(tripCountBefore + 1);
    // cleanup
    trips.pop();
    const order = orders.find((o) => o.id === orderId)!;
    order.tripId = undefined; order.assignedVehicleId = undefined;
    order.assignedDriverId = undefined; order.activityLog.pop();
  });

  it("vincula el viaje a la orden y registra actividad", async () => {
    if (!orderId || !vehicleId || !driverId) return;
    const logBefore = orders.find((o) => o.id === orderId)!.activityLog.length;
    await api.createTripFromPlanning([orderId], vehicleId, driverId);
    const order = orders.find((o) => o.id === orderId)!;
    expect(order.tripId).toBeDefined();
    expect(order.assignedVehicleId).toBe(vehicleId);
    expect(order.activityLog.length).toBe(logBefore + 1);
    // cleanup
    trips.pop();
    order.tripId = undefined; order.assignedVehicleId = undefined;
    order.assignedDriverId = undefined; order.activityLog.pop();
  });

  it("crea múltiples viajes para múltiples órdenes", async () => {
    const plannable = orders.filter((o) => o.status === "planificada" && !o.tripId).slice(0, 3);
    if (plannable.length < 2 || !vehicleId || !driverId) return;
    const orderIds = plannable.map((o) => o.id);
    const created = await api.createTripFromPlanning(orderIds, vehicleId, driverId);
    expect(created).toHaveLength(orderIds.length);
    expect(trips.length).toBe(tripCountBefore + orderIds.length);
    // cleanup
    for (let i = 0; i < orderIds.length; i++) {
      trips.pop();
      const order = orders.find((o) => o.id === orderIds[i])!;
      order.tripId = undefined; order.assignedVehicleId = undefined;
      order.assignedDriverId = undefined; order.activityLog.pop();
    }
  });

  it("rechaza vehículo no disponible", async () => {
    const busyVehicle = vehicles.find((v) => v.status !== "disponible");
    if (!busyVehicle || !orderId || !driverId) return;
    await expect(api.createTripFromPlanning([orderId], busyVehicle.id, driverId))
      .rejects.toThrow("no está disponible");
  });

  it("rechaza conductor no disponible", async () => {
    const busyDriver = drivers.find((d) => d.status !== "disponible");
    if (!busyDriver || !orderId || !vehicleId) return;
    await expect(api.createTripFromPlanning([orderId], vehicleId, busyDriver.id))
      .rejects.toThrow("no está disponible");
  });

  it("rechaza orden que ya tiene viaje asignado", async () => {
    const withTrip = orders.find((o) => o.tripId);
    if (!withTrip || !vehicleId || !driverId) return;
    await expect(api.createTripFromPlanning([withTrip.id], vehicleId, driverId))
      .rejects.toThrow("ya tiene un viaje");
  });

  it("el viaje recién creado tiene distanceKm y etaMinutes > 0", async () => {
    if (!orderId || !vehicleId || !driverId) return;
    const [trip] = await api.createTripFromPlanning([orderId], vehicleId, driverId);
    expect(trip.distanceKm).toBeGreaterThan(0);
    expect(trip.etaMinutes).toBeGreaterThan(0);
    // cleanup
    trips.pop();
    const order = orders.find((o) => o.id === orderId)!;
    order.tripId = undefined; order.assignedVehicleId = undefined;
    order.assignedDriverId = undefined; order.activityLog.pop();
  });
});
