import { z } from "zod";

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

export const CITY_COORDS: Record<string, [number, number]> = {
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
