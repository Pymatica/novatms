import type { Vehicle, VehicleStatus, FuelType } from "./types";

// Fecha base del sistema (coherente con el resto de mocks): 2026-06-17
const TODAY = new Date("2026-06-17T00:00:00Z");
function dateOffset(days: number): string {
  const d = new Date(TODAY.getTime() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

const SPECS: { brand: string; model: string; type: string; fuel: FuelType; tank: number; cap: number }[] = [
  { brand: "Volvo",        model: "FH 460",      type: "Tracto",  fuel: "diésel", tank: 600, cap: 28000 },
  { brand: "Scania",       model: "R 450",       type: "Tracto",  fuel: "diésel", tank: 650, cap: 30000 },
  { brand: "Mercedes-Benz",model: "Actros 2545", type: "Tracto",  fuel: "diésel", tank: 580, cap: 27000 },
  { brand: "Freightliner", model: "Cascadia",    type: "Tracto",  fuel: "diésel", tank: 700, cap: 32000 },
  { brand: "Volvo",        model: "FM 370",      type: "Camión",  fuel: "diésel", tank: 400, cap: 16000 },
  { brand: "Hino",         model: "500 Series",  type: "Camión",  fuel: "diésel", tank: 200, cap: 11000 },
  { brand: "Volkswagen",   model: "e-Delivery",  type: "Camión",  fuel: "eléctrico", tank: 0, cap: 9000 },
];

// Mezcla de estados de mantenimiento: km recorridos desde el último servicio.
// Intervalo = 20.000 km → 22000 vencido, 19000 próximo, 8000/14000 ok.
const SINCE_LAST = [22000, 8000, 19000, 14000, 21500, 6000, 18800, 11000];

// Mezcla de vencimientos documentales (offset en días desde hoy).
const DOC_OFFSETS: { tech: number; permit: number; insurance: number }[] = [
  { tech: 120, permit: 200, insurance: 95 },   // todo vigente
  { tech: -8,  permit: 150, insurance: 40 },    // revisión técnica vencida
  { tech: 18,  permit: 25,  insurance: 210 },   // permiso por vencer
  { tech: 300, permit: 12,  insurance: -15 },   // seguro vencido + permiso por vencer
  { tech: 60,  permit: 90,  insurance: 75 },    // vigente
];

const STATUSES: VehicleStatus[] = ["en_ruta", "disponible", "mantenimiento"];

export const vehicles: Vehicle[] = Array.from({ length: 30 }, (_, i) => {
  const spec = SPECS[i % SPECS.length];
  const status = STATUSES[i % 3];
  const odometerKm = 95_000 + i * 16_400 + (i % 4) * 5_300;
  const serviceIntervalKm = 20_000;
  const lastServiceKm = odometerKm - SINCE_LAST[i % SINCE_LAST.length];
  const docs = DOC_OFFSETS[i % DOC_OFFSETS.length];
  const acqYear = 2018 + (i % 7);

  return {
    id: `v${i + 1}`,
    plate: `${["AB", "CD", "EF", "GH", "JK", "LM"][i % 6]}-${1000 + i * 7}`,
    type: spec.type,
    brand: spec.brand,
    model: spec.model,
    year: acqYear,
    status,
    capacityKg: spec.cap,
    branchId: `b${(i % 3) + 1}`,
    vin: `9BW${spec.brand.slice(0, 2).toUpperCase()}${(11000 + i * 137).toString().padStart(5, "0")}P${i.toString().padStart(2, "0")}4521`,
    odometerKm,
    fuelType: spec.fuel,
    tankCapacityL: spec.tank,
    acquisitionDate: `${acqYear}-0${(i % 9) + 1}-15`,
    acquisitionCost: 48_000_000 + (i % 6) * 9_500_000,
    assignedDriverId: `d${(i % 20) + 1}`,
    serviceIntervalKm,
    lastServiceKm,
    technicalReviewExpiry: dateOffset(docs.tech),
    circulationPermitExpiry: dateOffset(docs.permit),
    insuranceExpiry: dateOffset(docs.insurance),
  };
});
