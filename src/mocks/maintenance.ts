import type { MaintenanceRecord, MaintenanceStatus } from "./types";
import { vehicles } from "./vehicles";

const statuses: MaintenanceStatus[] = ["completado", "programado", "en_proceso"];
const types = ["Cambio de aceite", "Revisión de frenos", "Cambio de filtros", "Alineación y balanceo", "Reparación de motor", "Revisión técnica"];

export const maintenanceRecords: MaintenanceRecord[] = vehicles.slice(0, 20).map((v, i) => ({
  id: `m${i + 1}`, vehicleId: v.id, plate: v.plate,
  type: i % 3 === 0 ? "correctivo" : "preventivo",
  description: types[i % types.length],
  date: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T09:00:00Z`,
  cost: 80000 + (i % 6) * 45000,
  status: statuses[i % statuses.length],
  odometerKm: 120000 + i * 8500,
}));
