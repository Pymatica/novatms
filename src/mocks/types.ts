export type Role = "super_admin" | "operador" | "planificador";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  branchId: string;
}

export interface Branch { id: string; name: string; city: string; }
export interface Company { id: string; name: string; rut: string; branches: Branch[]; }

export interface Customer {
  id: string; name: string; rut: string; contact: string;
  email: string; phone: string; city: string; activeOrders: number;
}

export interface Carrier {
  id: string; name: string; rut: string; contact: string; email: string;
  phone: string; city: string; vehicles: number; rating: number;
}

export type VehicleStatus = "disponible" | "en_ruta" | "mantenimiento";
export interface Vehicle {
  id: string; plate: string; type: string; brand: string; model: string;
  year: number; status: VehicleStatus; capacityKg: number; branchId: string;
}

export interface Driver {
  id: string; name: string; rut: string; license: string;
  phone: string; status: "disponible" | "en_ruta" | "descanso"; branchId: string;
}

export type OrderStatus = "borrador" | "planificada" | "en_transito" | "entregada" | "cancelada";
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
  branchId: string;
  assignedVehicleId?: string; assignedVehiclePlate?: string;
  assignedDriverId?: string; assignedDriverName?: string;
  tripId?: string;
  activityLog: ActivityEntry[];
}

export type TripStatus = "programado" | "en_curso" | "retrasado" | "completado";

export interface TripNote {
  id: string; timestamp: string; author: string; text: string;
}

export interface Trip {
  id: string; code: string; orderId: string; vehicleId: string; vehiclePlate: string;
  driverId: string; driverName: string; status: TripStatus; progress: number; // 0..100
  etaMinutes: number; routeId: string; stops: Stop[];
  plannedAt: string;
  startedAt?: string;
  completedAt?: string;
  distanceKm: number;
  activityLog: ActivityEntry[];
  notes: TripNote[];
  incidentCount: number;
}

export interface GpsPosition { vehicleId: string; plate: string; lat: number; lng: number; speedKmh: number; tripId: string; }

export type IncidentSeverity = "baja" | "media" | "alta" | "critica";
export interface Incident {
  id: string; tripId: string; type: string; severity: IncidentSeverity;
  description: string; createdAt: string; resolved: boolean;
}

export type InvoiceStatus = "pagada" | "pendiente" | "vencida";
export interface Invoice {
  id: string; code: string; orderId: string; orderCode: string;
  customerId: string; customerName: string; issuedAt: string; dueDate: string;
  status: InvoiceStatus; net: number; iva: number; total: number; branchId: string;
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

export interface Rate {
  id: string; code: string; origin: string; destination: string;
  vehicleType: string; pricePerKm: number; baseFee: number; minCharge: number;
  validFrom: string; validTo: string; active: boolean;
}

export type ContractStatus = "vigente" | "por_vencer" | "vencido" | "borrador";
export interface Contract {
  id: string; code: string; partyType: "cliente" | "transportista"; partyId: string; partyName: string;
  startDate: string; endDate: string; status: ContractStatus; annualValue: number; rateIds: string[];
}

export interface AuditEntry {
  id: string; user: string; action: string; module: string; detail: string; timestamp: string;
}

export interface Kpi { id: string; label: string; value: number; unit: string; trend: number; target?: number; }
export interface Alert { id: string; severity: IncidentSeverity; message: string; createdAt: string; }
export interface GeoRoute { id: string; name: string; path: [number, number][]; }
