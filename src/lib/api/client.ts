import { delay } from "./delay";
import { company } from "@/mocks/company";
import { users } from "@/mocks/users";
import { customers } from "@/mocks/customers";
import { carriers } from "@/mocks/carriers";
import { rates } from "@/mocks/rates";
import { contracts } from "@/mocks/contracts";
import { auditEntries } from "@/mocks/audit";
import { vehicles } from "@/mocks/vehicles";
import { drivers } from "@/mocks/drivers";
import { orders } from "@/mocks/orders";
import { trips } from "@/mocks/trips";
import { incidents, alerts } from "@/mocks/incidents";
import { kpis, deliveriesByDay, fleetStatus } from "@/mocks/kpis";
import { invoices } from "@/mocks/invoices";
import { maintenanceRecords } from "@/mocks/maintenance";
import { fuelLoads } from "@/mocks/fuel";
import { tireRecords } from "@/mocks/tires";
import { tollPassages } from "@/mocks/tolls";
import { routes, positionAt } from "@/mocks/routes-geo";
import type { GpsPosition, Order, OrderStatus, OrderCost, InvoiceStatus, Stop, Trip, TripStatus, IncidentSeverity } from "@/mocks/types";

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  borrador: ["planificada", "cancelada"],
  planificada: ["en_transito", "cancelada"],
  en_transito: ["entregada", "cancelada"],
  entregada: [],
  cancelada: [],
};

const STATUS_ACTION: Record<OrderStatus, string> = {
  borrador: "Orden creada",
  planificada: "Orden confirmada como planificada",
  en_transito: "Despacho iniciado, en tránsito",
  entregada: "Entrega confirmada",
  cancelada: "Orden cancelada",
};

const CITY_COORDS: Record<string, [number, number]> = {
  "Santiago": [-33.4489, -70.6693],
  "Valparaíso": [-33.0472, -71.6127],
  "Concepción": [-36.8201, -73.0444],
  "La Serena": [-29.9027, -71.2519],
  "Temuco": [-38.7396, -72.5900],
  "Rancagua": [-34.1708, -70.7444],
  "Antofagasta": [-23.6524, -70.3954],
  "Iquique": [-20.2307, -70.1356],
};

export interface CreateOrderInput {
  customerId: string; customerName: string;
  originAddress: string; originCity: string;
  destinationAddress: string; destinationCity: string;
  plannedDate: string;
  cargoDescription: string; weightKg: number; volumeM3: number; units: number;
  cost: OrderCost;
}

export const api = {
  async getCompany() { await delay(); return company; },
  async getUsers() { await delay(); return users; },
  async getCustomers() { await delay(); return customers; },
  async getCustomer(id: string) { await delay(); return customers.find((c) => c.id === id) ?? null; },
  async getCarriers() { await delay(); return carriers; },
  async getCarrier(id: string) { await delay(); return carriers.find((c) => c.id === id) ?? null; },

  async getRates() { await delay(); return rates; },
  async getRate(id: string) { await delay(); return rates.find((r) => r.id === id) ?? null; },
  async getContracts() { await delay(); return contracts; },
  async getContract(id: string) { await delay(); return contracts.find((c) => c.id === id) ?? null; },

  async getVehicles() { await delay(); return vehicles; },
  async getVehicle(id: string) { await delay(); return vehicles.find((v) => v.id === id) ?? null; },
  async getDrivers() { await delay(); return drivers; },
  async getDriver(id: string) { await delay(); return drivers.find((d) => d.id === id) ?? null; },

  async getOrders(filter?: { status?: OrderStatus; q?: string }) {
    await delay();
    let res = orders;
    if (filter?.status) res = res.filter((o) => o.status === filter.status);
    if (filter?.q) {
      const q = filter.q.toLowerCase();
      res = res.filter((o) => o.code.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q));
    }
    return res;
  },
  async getOrder(id: string) { await delay(); return orders.find((o) => o.id === id) ?? null; },

  async createOrder(input: CreateOrderInput): Promise<Order> {
    await delay(500);
    const originCoord = CITY_COORDS[input.originCity] ?? [-33.45, -70.66];
    const destCoord = CITY_COORDS[input.destinationCity] ?? [-33.05, -71.61];
    const stops: Stop[] = [
      { id: `s${Date.now()}a`, sequence: 1, type: "origen", address: input.originAddress, city: input.originCity, lat: originCoord[0], lng: originCoord[1], plannedAt: input.plannedDate },
      { id: `s${Date.now()}b`, sequence: 2, type: "destino", address: input.destinationAddress, city: input.destinationCity, lat: destCoord[0], lng: destCoord[1], plannedAt: input.plannedDate },
    ];
    const newOrder: Order = {
      id: `o${orders.length + 1}`,
      code: `OT-2026-${String(orders.length + 1).padStart(4, "0")}`,
      customerId: input.customerId, customerName: input.customerName,
      status: "borrador", createdAt: new Date().toISOString(),
      origin: input.originCity, destination: input.destinationCity,
      stops, cargo: { description: input.cargoDescription, weightKg: input.weightKg, volumeM3: input.volumeM3, units: input.units },
      documents: [], cost: input.cost, branchId: "b1",
      activityLog: [{ id: "a0", timestamp: new Date().toISOString(), user: "Admin", action: "Orden creada" }],
    };
    orders.push(newOrder);
    return newOrder;
  },

  async updateOrderStatus(id: string, newStatus: OrderStatus): Promise<Order> {
    await delay(400);
    const order = orders.find((o) => o.id === id);
    if (!order) throw new Error("Orden no encontrada");
    if (!VALID_TRANSITIONS[order.status].includes(newStatus))
      throw new Error(`Transición inválida: ${order.status} → ${newStatus}`);
    order.status = newStatus;
    order.activityLog.push({ id: `a${Date.now()}`, timestamp: new Date().toISOString(), user: "Admin", action: STATUS_ACTION[newStatus] });
    return { ...order };
  },

  async assignOrder(id: string, vehicleId: string, driverId: string): Promise<Order> {
    await delay(400);
    const order = orders.find((o) => o.id === id);
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    const driver = drivers.find((d) => d.id === driverId);
    if (!order || !vehicle || !driver) throw new Error("Datos inválidos");
    order.assignedVehicleId = vehicleId;
    order.assignedVehiclePlate = vehicle.plate;
    order.assignedDriverId = driverId;
    order.assignedDriverName = driver.name;
    order.activityLog.push({ id: `a${Date.now()}`, timestamp: new Date().toISOString(), user: "Admin", action: `Asignado: ${vehicle.plate} · ${driver.name}` });
    return { ...order };
  },

  async getPlannableOrders() {
    await delay();
    return orders.filter((o) => o.status === "planificada" && !o.tripId);
  },

  async createTripFromPlanning(orderIds: string[], vehicleId: string, driverId: string): Promise<Trip[]> {
    await delay(600);
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    const driver = drivers.find((d) => d.id === driverId);
    if (!vehicle || !driver) throw new Error("Vehículo o conductor no encontrado");
    if (vehicle.status !== "disponible") throw new Error("El vehículo no está disponible");
    if (driver.status !== "disponible") throw new Error("El conductor no está disponible");

    const ROUTE_KM: Record<string, number> = { r1: 120, r2: 520, r3: 345 };
    const findRoute = (origin: string, dest: string) => {
      if (origin === "Santiago" && dest === "Valparaíso") return "r1";
      if (origin === "Santiago" && dest === "Concepción") return "r2";
      if (origin === "Valparaíso" && dest === "La Serena") return "r3";
      return routes[(origin.charCodeAt(0) + dest.charCodeAt(0)) % routes.length].id;
    };

    const created: Trip[] = [];
    const now = new Date().toISOString();

    for (const orderId of orderIds) {
      const order = orders.find((o) => o.id === orderId);
      if (!order) throw new Error(`Orden ${orderId} no encontrada`);
      if (order.tripId) throw new Error(`La orden ${order.code} ya tiene un viaje asignado`);

      const routeId = findRoute(order.origin, order.destination);
      const distanceKm = ROUTE_KM[routeId] ?? 200;
      const newTrip: Trip = {
        id: `t${trips.length + 1}`,
        code: `VJ-2026-${String(trips.length + 1).padStart(4, "0")}`,
        orderId: order.id, vehicleId: vehicle.id, vehiclePlate: vehicle.plate,
        driverId: driver.id, driverName: driver.name,
        status: "programado", progress: 0,
        etaMinutes: Math.round(distanceKm / 80 * 60),
        routeId, stops: order.stops, plannedAt: now,
        distanceKm, activityLog: [{ id: "ta0", timestamp: now, user: "Planificador", action: "Viaje creado desde planificación" }],
        notes: [], incidentCount: 0,
      };
      trips.push(newTrip);

      order.tripId = newTrip.id;
      order.assignedVehicleId = vehicle.id;
      order.assignedVehiclePlate = vehicle.plate;
      order.assignedDriverId = driver.id;
      order.assignedDriverName = driver.name;
      order.activityLog.push({ id: `a${Date.now()}`, timestamp: now, user: "Planificador", action: `Viaje ${newTrip.code} creado — ${vehicle.plate} · ${driver.name}` });
      created.push(newTrip);
    }
    return created;
  },

  async getTrips(filter?: { status?: TripStatus; q?: string }) {
    await delay();
    let res = trips;
    if (filter?.status) res = res.filter((t) => t.status === filter.status);
    if (filter?.q) {
      const q = filter.q.toLowerCase();
      res = res.filter((t) =>
        t.code.toLowerCase().includes(q) ||
        t.vehiclePlate.toLowerCase().includes(q) ||
        t.driverName.toLowerCase().includes(q),
      );
    }
    return res;
  },
  async getTrip(id: string) { await delay(); return trips.find((t) => t.id === id) ?? null; },

  async updateTripStatus(id: string, newStatus: TripStatus) {
    await delay(400);
    const trip = trips.find((t) => t.id === id);
    if (!trip) throw new Error("Viaje no encontrado");
    const VALID: Record<TripStatus, TripStatus[]> = {
      programado: ["en_curso"],
      en_curso: ["retrasado", "completado"],
      retrasado: ["en_curso", "completado"],
      completado: [],
    };
    if (!VALID[trip.status].includes(newStatus))
      throw new Error(`Transición inválida: ${trip.status} → ${newStatus}`);
    const ACTION: Record<TripStatus, string> = {
      programado: "Viaje programado", en_curso: "Viaje iniciado",
      retrasado: "Marcado como retrasado", completado: "Viaje completado",
    };
    trip.status = newStatus;
    if (newStatus === "en_curso" && !trip.startedAt) trip.startedAt = new Date().toISOString();
    if (newStatus === "completado") { trip.completedAt = new Date().toISOString(); trip.progress = 100; trip.etaMinutes = 0; }
    trip.activityLog.push({ id: `ta${Date.now()}`, timestamp: new Date().toISOString(), user: "Admin", action: ACTION[newStatus] });
    return { ...trip };
  },

  async updateTripProgress(id: string, progress: number) {
    await delay(150);
    const trip = trips.find((t) => t.id === id);
    if (!trip) throw new Error("Viaje no encontrado");
    trip.progress = Math.min(100, Math.max(0, Math.round(progress)));
    const remaining = trip.distanceKm * (1 - trip.progress / 100);
    trip.etaMinutes = trip.status === "completado" ? 0 : Math.round(remaining / 80 * 60);
    return { ...trip };
  },

  async addTripNote(id: string, author: string, text: string) {
    await delay(300);
    const trip = trips.find((t) => t.id === id);
    if (!trip) throw new Error("Viaje no encontrado");
    const note = { id: `tn${Date.now()}`, timestamp: new Date().toISOString(), author, text };
    trip.notes.push(note);
    trip.activityLog.push({ id: `ta${Date.now()}`, timestamp: new Date().toISOString(), user: author, action: `Nota: "${text.slice(0, 60)}${text.length > 60 ? "…" : ""}"` });
    return { ...trip };
  },

  async reportTripIncident(id: string, type: string, severity: IncidentSeverity, description: string) {
    await delay(400);
    const trip = trips.find((t) => t.id === id);
    if (!trip) throw new Error("Viaje no encontrado");
    incidents.push({ id: `inc${incidents.length + 1}`, tripId: id, type, severity, description, createdAt: new Date().toISOString(), resolved: false });
    trip.incidentCount++;
    trip.activityLog.push({ id: `ta${Date.now()}`, timestamp: new Date().toISOString(), user: "Admin", action: `Incidencia reportada: ${type} (${severity})` });
    if ((severity === "alta" || severity === "critica") && trip.status === "en_curso") {
      trip.status = "retrasado";
      trip.activityLog.push({ id: `ta${Date.now() + 1}`, timestamp: new Date().toISOString(), user: "Sistema", action: "Estado cambiado a retrasado por incidencia crítica" });
    }
    return { ...trip };
  },

  async getInvoices(filter?: { status?: InvoiceStatus; q?: string }) {
    await delay();
    let res = invoices;
    if (filter?.status) res = res.filter((inv) => inv.status === filter.status);
    if (filter?.q) {
      const q = filter.q.toLowerCase();
      res = res.filter((inv) => inv.code.toLowerCase().includes(q) || inv.customerName.toLowerCase().includes(q));
    }
    return res;
  },
  async getInvoice(id: string) { await delay(); return invoices.find((inv) => inv.id === id) ?? null; },

  async getMaintenance() { await delay(); return maintenanceRecords; },
  async getFuelLoads() { await delay(); return fuelLoads; },
  async getTires() { await delay(); return tireRecords; },
  async getTolls() { await delay(); return tollPassages; },

  async getAudit() { await delay(); return auditEntries; },

  async getIncidents() { await delay(); return incidents; },
  async getAlerts() { await delay(); return alerts; },
  async getKpis() { await delay(); return kpis; },
  async getDashboardCharts() { await delay(); return { deliveriesByDay, fleetStatus }; },

  async getVehiclePositions(): Promise<GpsPosition[]> {
    await delay();
    return trips
      .filter((t) => t.status === "en_curso" || t.status === "retrasado")
      .map((t) => {
        const route = routes.find((r) => r.id === t.routeId) ?? routes[0];
        const [lat, lng] = positionAt(route, t.progress / 100);
        return { vehicleId: t.vehicleId, plate: t.vehiclePlate, lat, lng, speedKmh: 60 + (t.progress % 30), tripId: t.id };
      });
  },
};
