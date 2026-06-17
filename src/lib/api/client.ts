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
import type { GpsPosition, OrderStatus, InvoiceStatus } from "@/mocks/types";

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
