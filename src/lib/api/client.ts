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
import type { GpsPosition, Order, OrderStatus, OrderCost, InvoiceStatus, Stop } from "@/mocks/types";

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

  async getTrips() { await delay(); return trips; },
  async getTrip(id: string) { await delay(); return trips.find((t) => t.id === id) ?? null; },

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
