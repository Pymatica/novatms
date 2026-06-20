import type { Driver, DriverStatus } from "./types";

const TODAY = new Date("2026-06-17T00:00:00Z");
function dateOffset(days: number): string {
  return new Date(TODAY.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}
function hoursAgo(h: number): string {
  return new Date(TODAY.getTime() - h * 3_600_000).toISOString().slice(0, 19) + "Z";
}

const FIRST = ["Juan", "Pedro", "Luis", "Carlos", "Diego", "Marco", "Felipe", "Raúl", "Iván", "Tomás"];
const LAST = ["Pérez", "Soto", "Muñoz", "Rojas", "Díaz", "Vega", "Castro", "Reyes", "Flores", "Tapia"];
const STATUSES: DriverStatus[] = ["en_ruta", "disponible", "descanso"];

// Vencimientos documentales (offset días desde hoy): mezcla vencido/por vencer/vigente.
const LICENSE_OFFSET = [180, -5, 22, 300, 60, 14, 240, -20, 120, 45];
const MEDICAL_OFFSET = [90, 200, -10, 18, 150, 75, 28, 310, -3, 130];
// Horas conducidas últimos 7 días (límite 60): mezcla normal/alerta/excedido.
const HOURS_7D = [38, 52, 61, 45, 58, 33, 64, 41, 55, 29];

export const drivers: Driver[] = Array.from({ length: 20 }, (_, i) => {
  const hireYear = 2015 + (i % 10);
  return {
    id: `d${i + 1}`,
    name: `${FIRST[i % 10]} ${LAST[(i + 3) % 10]}`,
    rut: `1${i}.${(200 + i).toString()}.${(300 + i).toString()}-${i % 10}`,
    license: `A-${4 + (i % 2)}`,
    phone: `+569 ${5000 + i * 137}`.slice(0, 13),
    status: STATUSES[i % 3],
    branchId: `b${(i % 3) + 1}`,
    email: `${FIRST[i % 10].toLowerCase()}.${LAST[(i + 3) % 10].toLowerCase()}@novatrans.cl`,
    hireDate: `${hireYear}-0${(i % 9) + 1}-12`,
    rating: Math.round((3.4 + ((i * 7) % 17) / 10) * 10) / 10, // 3.4..5.0
    licenseExpiry: dateOffset(LICENSE_OFFSET[i % LICENSE_OFFSET.length]),
    medicalExamExpiry: dateOffset(MEDICAL_OFFSET[i % MEDICAL_OFFSET.length]),
    hoursLast7Days: HOURS_7D[i % HOURS_7D.length],
    weeklyHoursLimit: 60,
    lastRestAt: hoursAgo(4 + (i % 12)),
  };
});
