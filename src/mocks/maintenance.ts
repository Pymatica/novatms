import type { MaintenanceRecord } from "./types";
import { vehicles } from "./vehicles";

const PREVENTIVE = ["Cambio de aceite y filtros", "Revisión de frenos", "Alineación y balanceo", "Mantención programada 20.000 km", "Cambio de correa de distribución"];
const CORRECTIVE = ["Reparación de sistema de frenos", "Cambio de embrague", "Reparación de caja de cambios", "Reemplazo de turbo", "Reparación eléctrica"];

function isoAt(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month - 1, day, 9, 0, 0)).toISOString().slice(0, 19) + "Z";
}

// Por cada vehículo (primeros 18) generamos su bitácora de mantenimiento:
//  - servicio más reciente COMPLETADO exactamente en lastServiceKm (coherente
//    con el cálculo de próximo servicio del vehículo),
//  - 1-2 servicios históricos por debajo,
//  - si el vehículo está en estado "mantenimiento", un servicio EN_PROCESO,
//  - para algunos, un servicio PROGRAMADO en el próximo hito de km.
export const maintenanceRecords: MaintenanceRecord[] = vehicles.slice(0, 18).flatMap((v, vi) => {
  const recs: MaintenanceRecord[] = [];
  const nextServiceKm = v.lastServiceKm + v.serviceIntervalKm;

  // Histórico (más antiguos)
  for (let h = 2; h >= 1; h--) {
    recs.push({
      id: `m-${v.id}-h${h}`,
      vehicleId: v.id,
      plate: v.plate,
      type: (vi + h) % 3 === 0 ? "correctivo" : "preventivo",
      description: (vi + h) % 3 === 0 ? CORRECTIVE[(vi + h) % CORRECTIVE.length] : PREVENTIVE[(vi + h) % PREVENTIVE.length],
      date: isoAt(2026, 2 + h, ((vi + h) % 26) + 1),
      cost: 95_000 + ((vi + h) % 6) * 60_000,
      status: "completado",
      odometerKm: v.lastServiceKm - h * v.serviceIntervalKm,
    });
  }

  // Último servicio completado (define lastServiceKm)
  recs.push({
    id: `m-${v.id}-last`,
    vehicleId: v.id,
    plate: v.plate,
    type: "preventivo",
    description: "Mantención programada 20.000 km",
    date: isoAt(2026, 5, (vi % 27) + 1),
    cost: 140_000 + (vi % 5) * 35_000,
    status: "completado",
    odometerKm: v.lastServiceKm,
  });

  // En proceso si el vehículo está en taller
  if (v.status === "mantenimiento") {
    recs.push({
      id: `m-${v.id}-wip`,
      vehicleId: v.id,
      plate: v.plate,
      type: "correctivo",
      description: CORRECTIVE[vi % CORRECTIVE.length],
      date: isoAt(2026, 6, 15),
      cost: 320_000 + (vi % 4) * 80_000,
      status: "en_proceso",
      odometerKm: v.odometerKm,
    });
  }

  // Programado en el próximo hito (uno de cada dos)
  if (vi % 2 === 0) {
    recs.push({
      id: `m-${v.id}-next`,
      vehicleId: v.id,
      plate: v.plate,
      type: "preventivo",
      description: "Mantención programada 20.000 km",
      date: isoAt(2026, 7, (vi % 27) + 1),
      cost: 150_000,
      status: "programado",
      odometerKm: nextServiceKm,
    });
  }

  return recs;
});
