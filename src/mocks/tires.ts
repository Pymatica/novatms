import type { TireRecord, TireStatus } from "./types";
import { vehicles } from "./vehicles";

const POSITIONS = ["Delantera izq.", "Delantera der.", "Trasera izq. ext.", "Trasera izq. int.", "Trasera der. ext.", "Trasera der. int."];
const BRANDS = ["Michelin", "Bridgestone", "Goodyear", "Pirelli"];

// Estado derivado del milimetraje de banda de rodadura (norma: cambiar < 3 mm).
function statusForTread(treadMm: number): TireStatus {
  if (treadMm < 3) return "cambiar";
  if (treadMm < 5) return "desgaste";
  return "ok";
}

// 6 neumáticos por vehículo (primeros 14), con desgaste variable por posición.
export const tireRecords: TireRecord[] = vehicles.slice(0, 14).flatMap((v, vi) =>
  POSITIONS.map((position, p) => {
    const treadMm = 2 + ((vi * 3 + p * 2) % 9); // 2..10 mm
    const monthsAgo = (vi + p) % 11;
    const installed = new Date(Date.UTC(2026, 5 - monthsAgo, 10, 9, 0, 0));
    return {
      id: `tr-${v.id}-${p}`,
      vehicleId: v.id,
      plate: v.plate,
      position,
      brand: BRANDS[(vi + p) % BRANDS.length],
      installedAt: installed.toISOString().slice(0, 19) + "Z",
      treadMm,
      status: statusForTread(treadMm),
    };
  }),
);
