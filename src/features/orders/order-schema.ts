import { z } from "zod";
import { haversineKm } from "@/lib/geo";
import { rates } from "@/mocks/rates";
import type { OrderCost } from "@/mocks/types";

export const orderSchema = z.object({
  customerId: z.string().min(1, "Selecciona un cliente"),
  originAddress: z.string().min(3, "Ingresa la dirección de origen"),
  originCity: z.string().min(2, "Ingresa la ciudad de origen"),
  destinationAddress: z.string().min(3, "Ingresa la dirección de destino"),
  destinationCity: z.string().min(2, "Ingresa la ciudad de destino"),
  plannedDate: z.string().min(1, "Selecciona la fecha planificada"),
  cargoDescription: z.string().min(3, "Describe la carga (mín. 3 caracteres)"),
  weightKg: z.number({ error: "Ingresa un peso válido" }).positive("El peso debe ser mayor a 0"),
  volumeM3: z.number({ error: "Ingresa un volumen válido" }).positive("El volumen debe ser mayor a 0"),
  units: z.number({ error: "Ingresa las unidades" }).int("Debe ser número entero").positive("Las unidades deben ser mayor a 0"),
});

export type OrderFormData = z.infer<typeof orderSchema>;

const CITY_COORDS: Record<string, [number, number]> = {
  "Santiago": [-33.4489, -70.6693],
  "Valparaíso": [-33.0472, -71.6127],
  "Concepción": [-36.8201, -73.0444],
  "La Serena": [-29.9027, -71.2519],
  "Temuco": [-38.7396, -72.5900],
  "Rancagua": [-34.1708, -70.7444],
  "Antofagasta": [-23.6524, -70.3954],
  "Iquique": [-20.2307, -70.1356],
};

export const KNOWN_CITIES = Object.keys(CITY_COORDS);

export function estimateCost(originCity: string, destinationCity: string, weightKg: number): OrderCost {
  const originCoord = CITY_COORDS[originCity];
  const destCoord = CITY_COORDS[destinationCity];
  const distKm = originCoord && destCoord ? haversineKm(originCoord, destCoord) : 200;

  const rate = rates.find(
    (r) => r.active &&
      ((r.origin === originCity && r.destination === destinationCity) ||
       (r.origin === destinationCity && r.destination === originCity)),
  );

  const freight = rate
    ? Math.max(rate.minCharge, Math.round(rate.baseFee + distKm * rate.pricePerKm))
    : Math.max(120000, Math.round(50000 + distKm * 800));

  const tolls = Math.round(distKm * 50);
  const fuel = Math.round(weightKg * 8);
  const other = 5000;

  return { freight, tolls, fuel, other, total: freight + tolls + fuel + other };
}
