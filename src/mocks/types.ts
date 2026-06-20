export type Role = "admin" | "operador" | "planificador" | "finanzas";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  branchId: string;
}

export interface Branch { id: string; name: string; city: string; }
export interface Company { id: string; name: string; rut: string; branches: Branch[]; }

export type CustomerSegment = "estratégico" | "recurrente" | "ocasional";
export interface Customer {
  id: string; name: string; rut: string; contact: string;
  email: string; phone: string; city: string; activeOrders: number;
  segment: CustomerSegment;
  paymentDays: number;     // condiciones de pago: 30, 60 o 90 días
  creditLimit: number;     // límite de crédito CLP
  since: string;           // cliente desde (ISO date)
  industry: string;        // rubro
}

export type CarrierStatus = "activo" | "suspendido" | "en_evaluación";
export interface Carrier {
  id: string; name: string; rut: string; contact: string; email: string;
  phone: string; city: string; vehicles: number; rating: number;
  status: CarrierStatus;
  specialties: string[];
  zones: string[];
  since: string;
  otif: number;
}

export type VehicleStatus = "disponible" | "en_ruta" | "mantenimiento";
export type FuelType = "diésel" | "gasolina" | "eléctrico" | "GNC";
export interface Vehicle {
  id: string; plate: string; type: string; brand: string; model: string;
  year: number; status: VehicleStatus; capacityKg: number; branchId: string;
  vin: string;
  odometerKm: number;
  fuelType: FuelType;
  tankCapacityL: number;
  acquisitionDate: string;
  acquisitionCost: number;
  assignedDriverId?: string;
  serviceIntervalKm: number;
  lastServiceKm: number;
  technicalReviewExpiry: string;   // revisión técnica
  circulationPermitExpiry: string; // permiso de circulación
  insuranceExpiry: string;         // seguro obligatorio + voluntario
}

export type DriverStatus = "disponible" | "en_ruta" | "descanso";
export interface Driver {
  id: string; name: string; rut: string; license: string;
  phone: string; status: DriverStatus; branchId: string;
  email: string;
  hireDate: string;
  rating: number;                 // 0-5 (evaluación interna)
  licenseExpiry: string;          // vencimiento licencia de conducir
  medicalExamExpiry: string;      // examen psicosensotécnico
  hoursLast7Days: number;         // horas conducidas últimos 7 días
  weeklyHoursLimit: number;       // tope legal de jornada semanal
  lastRestAt: string;             // último descanso reglamentario
}

export type OrderStatus = "pendiente" | "asignada" | "en_curso" | "entregada" | "cancelada";
export interface Stop {
  id: string; sequence: number; type: "origen" | "destino" | "intermedia";
  address: string; city: string; lat: number; lng: number;
  plannedAt: string; arrivedAt?: string;
}
export interface Cargo { description: string; weightKg: number; volumeM3: number; units: number; }
export interface OrderDocument { id: string; name: string; type: string; uploadedAt: string; }
export interface OrderCost { freight: number; tolls: number; fuel: number; other: number; total: number; }

export interface ActivityEntry {
  id: string; timestamp: string; user: string; action: string;
}

export interface Order {
  id: string; code: string; customerId: string; customerName: string;
  status: OrderStatus; createdAt: string; origin: string; destination: string;
  stops: Stop[]; cargo: Cargo; documents: OrderDocument[]; cost: OrderCost;
  branchId?: string;
  assignedVehicleId?: string; assignedVehiclePlate?: string;
  assignedDriverId?: string; assignedDriverName?: string;
  tripIds: string[];
  rateId?: string;
  activityLog: ActivityEntry[];
}

export type TripStatus = "programado" | "en_curso" | "retrasado" | "completado";

export type TripEventType =
  | "salida_origen"
  | "parada"
  | "reanudacion"
  | "llegada_destino"
  | "retraso_detectado"
  | "incidente"
  | "nota_operador";

export interface TripEvent {
  id: string;
  type: TripEventType;
  timestamp: string;
  lat?: number;
  lng?: number;
  note?: string;
  auto: boolean;
}

export interface TripNote {
  id: string; timestamp: string; author: string; text: string;
}

export interface Trip {
  id: string; code: string; orderId: string; vehicleId: string; vehiclePlate: string;
  driverId: string; driverName: string; status: TripStatus; progress: number; // 0..100
  carrierId?: string; carrierName?: string;
  etaMinutes: number; routeId: string; stops: Stop[];
  plannedAt: string;
  startedAt?: string;
  completedAt?: string;
  distanceKm: number;
  activityLog: ActivityEntry[];
  notes: TripNote[];
  incidentCount: number;
  events: TripEvent[];
  lastEventAt?: string;
  stoppedSinceMinutes?: number;
  delayMinutes?: number;
}

export interface GpsPosition { vehicleId: string; plate: string; lat: number; lng: number; speedKmh: number; tripId: string; }

export interface LiveVehicle {
  vehicleId: string; plate: string;
  lat: number; lng: number; speedKmh: number;
  tripId: string; tripCode: string;
  driverId: string; driverName: string; driverPhone: string;
  status: TripStatus;
  progress: number;
  etaMinutes: number;
  routeId: string; routeName: string;
  incidentCount: number;
  orderId: string; originCity: string; destinationCity: string;
  distanceKm: number;
  startedAt?: string;
}

export type IncidentSeverity = "baja" | "media" | "alta" | "critica";
export interface Incident {
  id: string; tripId: string; type: string; severity: IncidentSeverity;
  description: string; createdAt: string; resolved: boolean;
  resolvedAt?: string; resolvedBy?: string; resolutionNote?: string;
  reportedBy: string;
  vehiclePlate: string; driverName: string; routeName: string;
}

export type InvoiceStatus = "borrador" | "emitida" | "enviada" | "pagada" | "vencida" | "anulada";
export type AgingBucket = "0-30" | "31-60" | "61-90" | "+90";

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: string; code: string; orderId: string; orderCode?: string;
  customerId: string; customerName: string; issuedAt: string; dueDate: string;
  status: InvoiceStatus; net: number; iva: number; total: number; branchId?: string;
  paymentTermDays: number;
  paidAt?: string;
  items: InvoiceLineItem[];
  notes?: string;
}

export type MaintenanceStatus = "programado" | "en_proceso" | "completado";
export interface MaintenanceRecord {
  id: string; vehicleId: string; plate: string; type: "preventivo" | "correctivo";
  description: string; date: string; cost: number; status: MaintenanceStatus; odometerKm: number;
}
export interface FuelLoad {
  id: string; vehicleId: string; plate: string; date: string;
  liters: number; costPerLiter: number; total: number; station: string; odometerKm: number;
}
export type TireStatus = "ok" | "desgaste" | "cambiar";
export interface TireRecord {
  id: string; vehicleId: string; plate: string; position: string; brand: string;
  installedAt: string; treadMm: number; status: TireStatus;
}
export interface TollPassage {
  id: string; vehicleId: string; plate: string; tollName: string; date: string; amount: number;
}

export type RateCategory = "regional" | "nacional" | "internacional";
export type RateValidity = "vigente" | "por_vencer" | "vencida";

export interface RateTier {
  upToKm: number;
  pricePerKm: number;
}

export interface Rate {
  id: string; code: string; origin: string; destination: string;
  vehicleType: string; pricePerKm: number; baseFee: number; minCharge: number;
  validFrom: string; validTo: string; active: boolean;
  distanceKm: number;
  category: RateCategory;
  tollSurchargePercentage: number;
  fuelSurchargePercentage: number;
  pricePerTonne?: number;
  weightCapacityTonne?: number;
  tiers?: RateTier[];
  notes?: string;
}

export type ContractStatus = "vigente" | "por_vencer" | "vencido" | "borrador";

export interface ContractClause {
  title: string;
  description: string;
}

export interface Contract {
  id: string; code: string; partyType: "cliente" | "transportista"; partyId: string; partyName: string;
  startDate: string; endDate: string; status: ContractStatus; annualValue: number; rateIds: string[];
  signedAt?: string;
  contactName: string;
  contactEmail: string;
  slaOtifTarget: number;
  penaltyPercentage: number;
  monthlyCap?: number;
  clauses: ContractClause[];
  notes?: string;
}

// ─── Liquidación de Viaje ─────────────────────────────────────────────────────

export type LiquidationStatus = "borrador" | "enviada" | "aprobada" | "rechazada";
export type ExpenseCategory = "combustible" | "peajes" | "viáticos" | "reparación" | "otro";

export interface TripExpense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;           // CLP sin IVA
  date: string;             // ISO date
  receipt?: string;         // referencia o número de boleta
}

export interface TripLiquidation {
  id: string;
  tripId: string;
  orderId: string;
  status: LiquidationStatus;
  expenses: TripExpense[];
  plannedCost: number;      // order.cost.total
  realCost: number;         // suma de expenses
  revenue: number;          // tarifa cobrada al cliente
  variance: number;         // realCost - plannedCost (+ = sobrecosto)
  variancePct: number;      // variance / plannedCost × 100
  margin: number;           // revenue - realCost
  marginPct: number;        // margin / revenue × 100
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectedAt?: string;
  rejectionNote?: string;
  createdAt: string;
  createdBy: string;
  notes?: string;
}

// ─── POD (Prueba de Entrega) ──────────────────────────────────────────────────

export type PodStatus = "pendiente" | "conforme" | "parcial" | "rechazada";

export interface PodDocument {
  id: string;
  tripId: string;
  orderId: string;
  status: PodStatus;
  receiverName: string;
  receiverRut?: string;
  deliveredAt: string;         // ISO timestamp
  signatureDataUrl?: string;   // base64 simulado
  photoUrls: string[];         // rutas simuladas
  observations?: string;
  rejectionReason?: string;    // solo cuando status === "rechazada"
  unitsDelivered: number;
  unitsOrdered: number;
  createdAt: string;
  createdBy: string;           // usuario que registró
  invoiceId?: string;          // enlazado tras auto-facturación
}

export interface AuditEntry {
  id: string; user: string; action: string; module: string; detail: string; timestamp: string;
}

export interface Kpi { id: string; label: string; value: number; unit: string; trend: number; target?: number; }
export interface Alert { id: string; severity: IncidentSeverity; message: string; createdAt: string; }
export interface GeoRoute { id: string; name: string; path: [number, number][]; }
