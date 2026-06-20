import type { FuelLoad } from "./types";
import { vehicles } from "./vehicles";

const STATIONS = ["Copec Ruta 5 Norte", "Shell Maipú", "Petrobras Quilicura", "Copec Valparaíso", "Aramco Concepción", "Copec La Serena"];

// Genera ~5 cargas por vehículo de combustión, con odómetro retrocediendo desde
// el actual y litros calibrados para un rendimiento realista (tracto ≈2.6 km/L,
// camión ≈3.4 km/L). Esto permite calcular el rendimiento real tanque a tanque.
export const fuelLoads: FuelLoad[] = vehicles
  .filter((v) => v.fuelType !== "eléctrico")
  .slice(0, 16)
  .flatMap((v, vi) => {
    const heavy = v.capacityKg >= 20_000;
    const stepKm = heavy ? 1300 : 1080;
    const targetEff = heavy ? 2.6 : 3.4;
    const liters = Math.round(stepKm / targetEff);
    const costPerLiter = 1150 + (vi % 5) * 22;
    const loads = 5;
    return Array.from({ length: loads }, (_, j) => {
      const odometerKm = v.odometerKm - j * stepKm;
      const daysAgo = j * 6 + (vi % 3);
      const date = new Date(Date.UTC(2026, 5, 17) - daysAgo * 86_400_000).toISOString().slice(0, 19) + "Z";
      return {
        id: `fl-${v.id}-${j}`,
        vehicleId: v.id,
        plate: v.plate,
        date,
        liters,
        costPerLiter,
        total: liters * costPerLiter,
        station: STATIONS[(vi + j) % STATIONS.length],
        odometerKm,
      };
    });
  });
