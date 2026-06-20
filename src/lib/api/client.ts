// ─── Mock imports (features not yet backed by real API) ───────────────────────
import { routes, positionAt } from "@/mocks/routes-geo";
import { delay } from "./delay";
import { http, setToken, setStoredUser, clearToken } from "./http";
import type {
  GpsPosition, LiveVehicle, Order, OrderStatus, OrderCost,
  Carrier, Company, Contract, Incident, Invoice, InvoiceStatus, Rate, Stop, Trip, TripStatus, IncidentSeverity,
  Customer, PodDocument, PodStatus, TripLiquidation,
  LiquidationStatus, TripExpense,
} from "@/mocks/types";

const CITY_COORDS: Record<string, [number, number]> = {
  "Santiago":    [-33.4489, -70.6693],
  "Valparaíso":  [-33.0472, -71.6127],
  "Concepción":  [-36.8201, -73.0444],
  "La Serena":   [-29.9027, -71.2519],
  "Temuco":      [-38.7396, -72.5900],
  "Rancagua":    [-34.1708, -70.7444],
  "Antofagasta": [-23.6524, -70.3954],
  "Iquique":     [-20.2307, -70.1356],
};

// ─── Transforms ───────────────────────────────────────────────────────────────
// Map snake_case DB fields that differ from frontend types

function toTrip(raw: Record<string, unknown>): Trip {
  return raw as unknown as Trip;
}

function toOrder(raw: Record<string, unknown>): Order {
  return {
    ...raw,
    activityLog: (raw.activityLog as unknown[]) ?? [],
    documents:   (raw.documents   as unknown[]) ?? [],
    stops:       (raw.stops       as unknown[]) ?? [],
    tripIds:     (raw.tripIds     as string[])  ?? [],
    cargo:       (raw.cargo as object) ?? { description: "", weightKg: 0, volumeM3: 0, units: 0 },
    cost:        (raw.cost  as object) ?? { freight: 0, tolls: 0, fuel: 0, other: 0, total: 0 },
  } as unknown as Order;
}

function toInvoice(raw: Record<string, unknown>): Invoice {
  return {
    ...raw,
    code:      (raw.code      as string | undefined) ?? String(raw.id),
    orderCode: (raw.orderCode as string | undefined) ?? String(raw.orderId ?? ""),
    items:     (raw.items     as unknown[]) ?? [],
  } as unknown as Invoice;
}

function toCustomer(raw: Record<string, unknown>): Customer {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    rut: String(raw.rut ?? ""),
    contact: String(raw.contact ?? raw.contactName ?? ""),
    email: String(raw.email ?? ""),
    phone: String(raw.phone ?? ""),
    city: String(raw.city ?? ""),
    activeOrders: Number(raw.activeOrders ?? 0),
    segment: (raw.segment as Customer["segment"]) ?? "recurrente",
    paymentDays: Number(raw.paymentDays ?? raw.creditDays ?? 30),
    creditLimit: Number(raw.creditLimit ?? 5_000_000),
    since: String(raw.since ?? raw.createdAt ?? new Date().toISOString().slice(0, 10)),
    industry: String(raw.industry ?? "General"),
  };
}

function toPod(raw: Record<string, unknown>): PodDocument {
  return {
    ...raw,
    signatureDataUrl: (raw.signatureUrl as string | undefined),
  } as unknown as PodDocument;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface CreateOrderInput {
  customerId: string; customerName: string;
  originAddress: string; originCity: string;
  destinationAddress: string; destinationCity: string;
  plannedDate: string;
  cargoDescription: string; weightKg: number; volumeM3: number; units: number;
  cost: OrderCost;
  rateId?: string;
}

export interface TenderBid {
  carrierId: string; carrierName: string;
  status: "invitado" | "ofertado" | "rechazado" | "ganador" | "perdedor";
  amount: number | null; respondedAt: string | null; note?: string;
}
export interface Tender {
  id: string; code: string; tripId: string;
  status: "abierta" | "adjudicada" | "desierta" | "cancelada";
  strategy: string; targetAmount: number; deadline?: string;
  awardedCarrierId?: string | null; awardedCarrierName?: string | null; awardedAmount?: number | null;
  bids: TenderBid[]; notes?: string; createdBy?: string; createdAt: string;
}

export interface FreightQuote {
  matched: boolean;
  rateId: string | null; rateCode: string | null; vehicleType: string | null;
  distanceKm: number; pricePerKm: number;
  appliedTier: { upToKm: number; pricePerKm: number } | null;
  baseFee: number; freight: number; tolls: number; fuel: number; other: number; total: number;
}

export const api = {

  // ── Auth ──────────────────────────────────────────────────────────────────
  async login(email: string, password: string) {
    const data = await http.post<{ token: string; refresh: string; user: { id: string; email: string; name: string; role: string } }>(
      "/auth/login", { email, password }
    );
    setToken(data.token, data.refresh);
    setStoredUser(data.user);
    return data.user;
  },

  async logout() {
    await http.post("/auth/logout", {}).catch(() => {});
    clearToken();
  },

  // ── Notifications ───────────────────────────────────────────────────────────
  async getNotifications() {
    return http.get<{ id: string; type: string; title: string; body: string; linkTo: string | null; read: boolean; createdAt: string }[]>("/notifications");
  },
  async markNotificationRead(id: string) {
    return http.patch<{ ok: boolean }>(`/notifications/${id}/read`, {});
  },
  async markAllNotificationsRead() {
    return http.post<{ ok: boolean }>("/notifications/read-all", {});
  },

  // ── Empresa / usuarios ──────────────────────────────────────────────────────
  async getCompany() { return http.get<Company>("/company"); },
  async getUsers()   { return http.get<{ id: string; name: string; email: string; role: string; branchId: string; active: boolean }[]>("/users"); },

  // ── Customers ─────────────────────────────────────────────────────────────
  async getCustomers() {
    const rows = await http.get<Record<string, unknown>[]>("/customers");
    return rows.map(toCustomer);
  },
  async getCustomer(id: string) {
    const row = await http.get<Record<string, unknown>>(`/customers/${id}`);
    return toCustomer(row);
  },
  async createCustomer(data: Omit<Customer, "id" | "activeOrders">) {
    return http.post<Customer>("/customers", data);
  },
  async getCustomerStats(customerId: string) {
    return http.get<unknown>(`/customers/${customerId}/stats`);
  },

  // ── Carriers (API real) ─────────────────────────────────────────────────────
  async getCarriers() {
    return http.get<Carrier[]>("/carriers");
  },
  async getCarrier(id: string) {
    return http.get<Carrier>(`/carriers/${id}`);
  },
  async getCarrierStats(carrierId: string) {
    return http.get<{
      totalTrips: number; activeTrips: number; completedTrips: number; delayedTrips: number;
      totalIncidents: number; contractValue: number; contracts: unknown[]; trips: unknown[];
    }>(`/carriers/${carrierId}/stats`);
  },

  // ── Rates / Contracts (API real) ───────────────────────────────────────────
  async getRates() {
    return http.get<Rate[]>("/rates");
  },
  async getRate(id: string) {
    return http.get<Rate>(`/rates/${id}`);
  },
  async getRateStats(rateId: string) {
    return http.get<{
      orders: unknown[]; totalOrders: number; completedOrders: number;
      totalBilled: number; avgFreight: number;
      contracts: unknown[]; contractCount: number; contractValue: number;
    }>(`/rates/${rateId}/stats`);
  },
  async getContracts() {
    return http.get<Contract[]>("/contracts");
  },
  async getContract(id: string) {
    return http.get<Contract>(`/contracts/${id}`);
  },
  async getContractStats(id: string) {
    return http.get<{
      orders: unknown[]; totalOrders: number; completedOrders: number;
      totalBilled: number; avgFreight: number;
      linkedRates: unknown[]; completedTrips: number; delayedTrips: number;
    }>(`/contracts/${id}/stats`);
  },

  // ── Vehicles ──────────────────────────────────────────────────────────────
  async getVehicles() {
    return http.get<unknown[]>("/vehicles");
  },
  async getVehicle(id: string) {
    return http.get<unknown>(`/vehicles/${id}`);
  },
  async getVehicleStats(vehicleId: string) {
    return http.get<unknown>(`/vehicles/${vehicleId}/stats`);
  },

  // ── Drivers ───────────────────────────────────────────────────────────────
  async getDrivers() {
    return http.get<unknown[]>("/drivers");
  },
  async getDriver(id: string) {
    return http.get<unknown>(`/drivers/${id}`);
  },
  async getDriverStats(driverId: string) {
    return http.get<unknown>(`/drivers/${driverId}/stats`);
  },

  // ── Orders ────────────────────────────────────────────────────────────────
  async getOrders(filter?: { status?: OrderStatus; q?: string }) {
    const params = new URLSearchParams();
    if (filter?.status) params.set("status", filter.status);
    if (filter?.q)      params.set("q", filter.q);
    const qs = params.toString();
    const rows = await http.get<Record<string, unknown>[]>(`/orders${qs ? `?${qs}` : ""}`);
    return rows.map(toOrder);
  },
  async getOrder(id: string) {
    const row = await http.get<Record<string, unknown>>(`/orders/${id}`);
    return toOrder(row);
  },

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const originCoord = CITY_COORDS[input.originCity] ?? [-33.45, -70.66];
    const destCoord   = CITY_COORDS[input.destinationCity] ?? [-33.05, -71.61];
    const stops: Stop[] = [
      { id: `s${Date.now()}a`, sequence: 1, type: "origen",  address: input.originAddress,      city: input.originCity,      lat: originCoord[0], lng: originCoord[1], plannedAt: input.plannedDate },
      { id: `s${Date.now()}b`, sequence: 2, type: "destino", address: input.destinationAddress, city: input.destinationCity, lat: destCoord[0],   lng: destCoord[1],   plannedAt: input.plannedDate },
    ];
    const row = await http.post<Record<string, unknown>>("/orders", {
      customerId:      input.customerId,
      customerName:    input.customerName,
      origin:          input.originAddress,
      originCity:      input.originCity,
      destination:     input.destinationAddress,
      destinationCity: input.destinationCity,
      cargo: { description: input.cargoDescription, weightKg: input.weightKg, volumeM3: input.volumeM3, units: input.units },
      cost: input.cost,
      rateId:          input.rateId,
      scheduledAt: input.plannedDate,
    });
    return toOrder({ ...row, stops });
  },

  async quoteOrder(input: { originCity: string; destinationCity: string; weightKg: number; vehicleType?: string }) {
    return http.post<FreightQuote>("/orders/quote", input);
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const row = await http.patch<Record<string, unknown>>(`/orders/${id}/status`, { status });
    return toOrder(row);
  },

  async assignOrder(id: string, vehicleId: string, driverId: string): Promise<Order> {
    const row = await http.patch<Record<string, unknown>>(`/orders/${id}/status`, { status: "asignada", vehicleId, driverId });
    return toOrder(row);
  },

  async getPlannableOrders() {
    const rows = await http.get<Record<string, unknown>[]>("/orders/plannable");
    return rows.map(toOrder);
  },

  async createTripFromPlanning(orderIds: string[], vehicleId: string, driverId: string, consolidate?: boolean) {
    const rows = await http.post<Record<string, unknown>[]>("/trips/from-planning", { orderIds, vehicleId, driverId, consolidate });
    return (rows ?? []).map(toTrip);
  },

  // ── Tenders (licitación) ────────────────────────────────────────────────────
  async getTenders() { return http.get<Tender[]>("/tenders"); },
  async getTender(id: string) { return http.get<Tender>(`/tenders/${id}`); },
  async createTender(input: { tripId: string; carrierIds: string[]; targetAmount: number; deadline?: string; strategy?: string }) {
    return http.post<Tender>("/tenders", input);
  },
  async submitBid(tenderId: string, carrierId: string, action: "ofertar" | "rechazar", amount?: number) {
    return http.post<Tender>(`/tenders/${tenderId}/bid`, { carrierId, action, amount });
  },
  async simulateTender(tenderId: string) { return http.post<Tender>(`/tenders/${tenderId}/simulate`, {}); },
  async awardTender(tenderId: string, carrierId: string) {
    return http.patch<Tender>(`/tenders/${tenderId}/award`, { carrierId });
  },
  async cancelTender(tenderId: string) { return http.patch<Tender>(`/tenders/${tenderId}/cancel`, {}); },

  async getFreightUnits(filter?: { tripId?: string; orderId?: string; status?: string }) {
    const p = new URLSearchParams();
    if (filter?.tripId)  p.set("tripId", filter.tripId);
    if (filter?.orderId) p.set("orderId", filter.orderId);
    if (filter?.status)  p.set("status", filter.status);
    const qs = p.toString();
    return http.get<{ id: string; code: string; orderId: string; tripId: string | null; customerName: string; originCity: string; destinationCity: string; weightKg: number; volumeM3: number; units: number; status: string }[]>(`/freight-units${qs ? `?${qs}` : ""}`);
  },

  // ── Trips ─────────────────────────────────────────────────────────────────
  async getTrips(filter?: { status?: TripStatus; q?: string }) {
    const params = new URLSearchParams();
    if (filter?.status) params.set("status", filter.status);
    if (filter?.q)      params.set("q", filter.q);
    const qs = params.toString();
    const rows = await http.get<Record<string, unknown>[]>(`/trips${qs ? `?${qs}` : ""}`);
    return rows.map(toTrip);
  },

  async getTrip(id: string) {
    const row = await http.get<Record<string, unknown>>(`/trips/${id}`);
    return toTrip(row);
  },

  async getTripTimeline(tripId: string) {
    const [trip, order] = await Promise.all([
      http.get<Record<string, unknown>>(`/trips/${tripId}`),
      http.get<Record<string, unknown>>(`/trips/${tripId}`).then((t) =>
        http.get<Record<string, unknown>>(`/orders/${t.orderId}`).catch(() => null)
      ),
    ]);
    const events = ((trip.events ?? []) as Record<string, unknown>[])
      .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    return { trip: toTrip(trip), order: order ? toOrder(order) : null, events };
  },

  async getActiveTrips() {
    const rows = await http.get<Record<string, unknown>[]>("/trips/active");
    return rows.map((t) => ({
      tripId: t.id as string,
      code: t.code as string,
      vehicleId: t.vehicleId as string,
      vehiclePlate: t.vehiclePlate as string,
      driverId: t.driverId as string,
      driverName: t.driverName as string,
      status: t.status as TripStatus,
      progress: (t.progress as number) ?? 0,
      origin: (t.originCity as string) ?? "—",
      destination: (t.destinationCity as string) ?? "—",
      distanceKm: (t.distanceKm as number) ?? 0,
      etaMinutes: (t.etaMinutes as number) ?? 0,
      delayMinutes: (t.delayMinutes as number) ?? 0,
      stoppedSinceMinutes: undefined as number | undefined,
      incidentCount: (t.incidentCount as number) ?? 0,
      lastEventAt: t.updatedAt as string,
      startedAt: t.startedAt as string | undefined,
      routeId: (t.routeId as string) ?? "r1",
    })).sort((a, b) => {
      if (a.status !== b.status) return a.status === "retrasado" ? -1 : 1;
      return b.delayMinutes - a.delayMinutes;
    });
  },

  async updateTripStatus(id: string, status: TripStatus) {
    const row = await http.patch<Record<string, unknown>>(`/trips/${id}/status`, { status });
    return toTrip(row);
  },

  async updateTripProgress(id: string, progress: number) {
    const row = await http.patch<Record<string, unknown>>(`/trips/${id}/progress`, { progress });
    return toTrip(row);
  },

  async addTripNote(id: string, author: string, text: string) {
    const row = await http.post<Record<string, unknown>>(`/trips/${id}/notes`, { author, text });
    return toTrip(row);
  },

  async reportTripIncident(id: string, type: string, severity: IncidentSeverity, description: string) {
    // Crea una incidencia real ligada al viaje (denormaliza placa/conductor/ruta server-side)
    return http.post<Incident>("/incidents", { tripId: id, type, severity, description });
  },

  // ── Invoices ──────────────────────────────────────────────────────────────
  async getInvoices(filter?: { status?: InvoiceStatus; q?: string }) {
    const params = new URLSearchParams();
    if (filter?.status) params.set("status", filter.status);
    if (filter?.q)      params.set("q", filter.q);
    const qs = params.toString();
    const rows = await http.get<Record<string, unknown>[]>(`/invoices${qs ? `?${qs}` : ""}`);
    return rows.map(toInvoice);
  },
  async getInvoice(id: string) {
    const row = await http.get<Record<string, unknown>>(`/invoices/${id}`);
    return toInvoice(row);
  },
  async getInvoiceOverview() {
    return http.get<unknown>("/invoices/overview");
  },
  async updateInvoiceStatus(id: string, status: InvoiceStatus) {
    const row = await http.patch<Record<string, unknown>>(`/invoices/${id}/status`, { status });
    return toInvoice(row);
  },

  // ── Fleet ops (API real) ───────────────────────────────────────────────────
  async getMaintenance() { return http.get<unknown[]>("/fleet/maintenance"); },
  async getFuelLoads()   { return http.get<unknown[]>("/fleet/fuel"); },
  async getTires()       { return http.get<unknown[]>("/fleet/tires"); },
  async getTolls()       { return http.get<unknown[]>("/fleet/tolls"); },

  // ── Incidents (API real) ───────────────────────────────────────────────────
  async getIncident(id: string) {
    return http.get<Incident>(`/incidents/${id}`);
  },
  async getIncidents() {
    return http.get<Incident[]>("/incidents");
  },
  async resolveIncident(id: string, resolutionNote: string, resolvedBy?: string) {
    return http.patch<Incident>(`/incidents/${id}/resolve`, { resolutionNote, resolvedBy });
  },

  // ── Dashboard (KPIs + charts + alertas reales desde la BD) ──────────────────
  async getDashboard() {
    return http.get<{
      kpis: { id: string; label: string; value: number; unit: string; trend: number; target?: number }[];
      deliveriesByDay: { day: string; entregas: number; planificadas: number }[];
      fleetStatus: { name: string; value: number }[];
      alerts: { id: string; severity: string; message: string; createdAt: string }[];
    }>("/dashboard");
  },

  // ── Geo / Tracking (mocks) ────────────────────────────────────────────────
  async getVehiclePositions(): Promise<GpsPosition[]> {
    await delay();
    const active = await api.getActiveTrips();
    return active.map((t) => {
      const route = routes.find((r) => r.id === t.routeId) ?? routes[0];
      const [lat, lng] = positionAt(route, (t.progress ?? 0) / 100);
      return { vehicleId: t.vehicleId, plate: t.vehiclePlate, lat, lng, speedKmh: 60, tripId: t.tripId };
    });
  },

  async getLiveFleet(): Promise<LiveVehicle[]> {
    await delay();
    const active = await api.getActiveTrips();
    return active.map((t) => {
      const route = routes.find((r) => r.id === t.routeId) ?? routes[0];
      const [lat, lng] = positionAt(route, (t.progress ?? 0) / 100);
      return {
        vehicleId: t.vehicleId, plate: t.vehiclePlate,
        lat, lng, speedKmh: 60,
        tripId: t.tripId, tripCode: t.code,
        driverId: t.driverId, driverName: t.driverName, driverPhone: "",
        status: t.status, progress: t.progress, etaMinutes: t.etaMinutes,
        routeId: t.routeId, routeName: route?.name ?? "",
        incidentCount: t.incidentCount,
        orderId: "", originCity: t.origin, destinationCity: t.destination,
        distanceKm: t.distanceKm, startedAt: t.startedAt,
      };
    });
  },

  // ── Audit (API real) ──────────────────────────────────────────────────────
  async getAudit() { return http.get<unknown[]>("/audit"); },

  // ── POD ───────────────────────────────────────────────────────────────────
  async getPod(tripId: string): Promise<PodDocument | null> {
    const row = await http.get<Record<string, unknown> | null>(`/pods/by-trip/${tripId}`);
    return row ? toPod(row) : null;
  },
  async getPods(): Promise<PodDocument[]> {
    const rows = await http.get<Record<string, unknown>[]>("/pods");
    return rows.map(toPod);
  },
  async submitPod(input: {
    tripId: string; orderId: string; status: PodStatus;
    receiverName: string; receiverRut?: string;
    observations?: string; rejectionReason?: string;
    unitsDelivered: number; unitsOrdered: number; createdBy: string;
  }): Promise<PodDocument> {
    const row = await http.post<Record<string, unknown>>("/pods", input);
    return toPod(row);
  },

  // ── Liquidaciones ─────────────────────────────────────────────────────────
  async getLiquidations(filter?: { status?: LiquidationStatus }): Promise<TripLiquidation[]> {
    const qs = filter?.status ? `?status=${filter.status}` : "";
    return http.get<TripLiquidation[]>(`/liquidations${qs}`);
  },
  async getLiquidation(id: string): Promise<TripLiquidation | null> {
    return http.get<TripLiquidation>(`/liquidations/${id}`);
  },
  async getLiquidationByTrip(tripId: string): Promise<TripLiquidation | null> {
    return http.get<TripLiquidation | null>(`/liquidations/by-trip/${tripId}`);
  },
  async createLiquidation(input: {
    tripId: string; orderId: string; plannedCost: number; revenue: number;
    expenses: Omit<TripExpense, "id">[]; notes?: string; createdBy: string;
  }): Promise<TripLiquidation> {
    return http.post<TripLiquidation>("/liquidations", {
      ...input,
      expenses: input.expenses.map((e, i) => ({ ...e, id: `exp-${i}-${Date.now()}` })),
    });
  },
  async updateLiquidationStatus(
    id: string,
    status: LiquidationStatus,
    meta?: { approvedBy?: string; rejectionNote?: string },
  ): Promise<TripLiquidation> {
    return http.patch<TripLiquidation>(`/liquidations/${id}/status`, { status, ...meta });
  },
};
