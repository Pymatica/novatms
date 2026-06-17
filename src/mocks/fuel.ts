import type { FuelLoad } from "./types";
import { vehicles } from "./vehicles";

const stations = ["Copec Ruta 5", "Shell Maipú", "Petrobras Quilicura", "Copec Valparaíso", "Aramco Concepción"];

export const fuelLoads: FuelLoad[] = vehicles.slice(0, 25).map((v, i) => {
  const liters = 180 + (i % 8) * 40;
  const costPerLiter = 1180 + (i % 5) * 25;
  return {
    id: `fl${i + 1}`, vehicleId: v.id, plate: v.plate,
    date: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T07:30:00Z`,
    liters, costPerLiter, total: liters * costPerLiter,
    station: stations[i % stations.length], odometerKm: 130000 + i * 7200,
  };
});
