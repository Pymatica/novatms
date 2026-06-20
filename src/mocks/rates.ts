import type { Rate } from "./types";

const LANES: Array<{
  origin: string; destination: string; distanceKm: number; category: Rate["category"];
}> = [
  { origin: "Santiago",    destination: "Valparaíso",  distanceKm: 120, category: "regional" },
  { origin: "Santiago",    destination: "Rancagua",    distanceKm: 87,  category: "regional" },
  { origin: "Santiago",    destination: "Concepción",  distanceKm: 513, category: "nacional" },
  { origin: "Santiago",    destination: "Temuco",      distanceKm: 677, category: "nacional" },
  { origin: "Valparaíso",  destination: "La Serena",   distanceKm: 435, category: "nacional" },
  { origin: "Concepción",  destination: "Temuco",      distanceKm: 323, category: "nacional" },
  { origin: "Santiago",    destination: "Antofagasta", distanceKm: 1370, category: "internacional" },
  { origin: "Santiago",    destination: "Iquique",     distanceKm: 1847, category: "internacional" },
];

const VEHICLE_SPECS: Array<{
  type: string; pricePerKm: number; baseFee: number; minCharge: number;
  tollSurchargePercentage: number; fuelSurchargePercentage: number;
  pricePerTonne: number; weightCapacityTonne: number;
  tiers?: import("./types").RateTier[];
}> = [
  {
    type: "Camión", pricePerKm: 820, baseFee: 45000, minCharge: 120000,
    tollSurchargePercentage: 8, fuelSurchargePercentage: 5,
    pricePerTonne: 4200, weightCapacityTonne: 10,
    tiers: [{ upToKm: 200, pricePerKm: 820 }, { upToKm: 500, pricePerKm: 740 }, { upToKm: 99999, pricePerKm: 680 }],
  },
  {
    type: "Tracto", pricePerKm: 1100, baseFee: 65000, minCharge: 180000,
    tollSurchargePercentage: 12, fuelSurchargePercentage: 7,
    pricePerTonne: 3800, weightCapacityTonne: 28,
    tiers: [{ upToKm: 300, pricePerKm: 1100 }, { upToKm: 700, pricePerKm: 980 }, { upToKm: 99999, pricePerKm: 890 }],
  },
  {
    type: "Refrigerado", pricePerKm: 1350, baseFee: 85000, minCharge: 220000,
    tollSurchargePercentage: 10, fuelSurchargePercentage: 9,
    pricePerTonne: 6500, weightCapacityTonne: 8,
    // Sin tiers — tarifa plana por el costo del equipo de frío
  },
];

const NOTES: Record<string, string> = {
  "Santiago-Antofagasta":   "Incluye descanso obligatorio en La Serena. Tarifa sujeta a ajuste trimestral.",
  "Santiago-Iquique":       "Ruta altiplánica — recargo de 15% en temporada invernal (mayo–agosto).",
  "Santiago-Concepción":    "Paso por ruta 5 sur — peajes cobrados con factura mensual.",
  "Valparaíso-La Serena":   "Trayecto costero. Verificar condiciones climáticas en invierno.",
};

const VALID_FROM = "2026-01-01";
const VALID_TO   = "2026-12-31";
// Some rates expire sooner to test validity states
const EXPIRY_OVERRIDES: Record<number, string> = {
  2: "2026-07-15", // por_vencer (< 30 días)
  5: "2026-05-31", // vencida
  10: "2026-07-20",
  14: "2026-04-30", // vencida
};

let idx = 0;
export const rates: Rate[] = LANES.flatMap((lane) =>
  VEHICLE_SPECS.map((spec) => {
    const i = idx++;
    const overrideValidTo = EXPIRY_OVERRIDES[i];
    const noteKey = `${lane.origin}-${lane.destination}`;
    return {
      id: `rt${i + 1}`,
      code: `TAR-${String(i + 1).padStart(3, "0")}`,
      origin: lane.origin,
      destination: lane.destination,
      distanceKm: lane.distanceKm,
      category: lane.category,
      vehicleType: spec.type,
      pricePerKm: spec.pricePerKm + (i % 3) * 40,
      baseFee: spec.baseFee,
      minCharge: spec.minCharge,
      tollSurchargePercentage: spec.tollSurchargePercentage,
      fuelSurchargePercentage: spec.fuelSurchargePercentage,
      pricePerTonne: spec.pricePerTonne,
      weightCapacityTonne: spec.weightCapacityTonne,
      tiers: spec.tiers,
      validFrom: VALID_FROM,
      validTo: overrideValidTo ?? VALID_TO,
      active: i % 7 !== 0,
      notes: NOTES[noteKey],
    };
  }),
);
