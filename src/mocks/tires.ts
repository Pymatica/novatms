import type { TireRecord, TireStatus } from "./types";
import { vehicles } from "./vehicles";

const positions = ["Delantera izq.", "Delantera der.", "Trasera izq. ext.", "Trasera der. ext."];
const brands = ["Michelin", "Bridgestone", "Goodyear", "Pirelli"];
const statuses: TireStatus[] = ["ok", "desgaste", "cambiar"];

export const tireRecords: TireRecord[] = vehicles.slice(0, 24).map((v, i) => ({
  id: `tr${i + 1}`, vehicleId: v.id, plate: v.plate,
  position: positions[i % positions.length],
  brand: brands[i % brands.length],
  installedAt: `2026-0${(i % 5) + 1}-10T09:00:00Z`,
  treadMm: 3 + (i % 8),
  status: statuses[i % statuses.length],
}));
