import type { Driver } from "./types";
const first = ["Juan","Pedro","Luis","Carlos","Diego","Marco","Felipe","Raúl","Iván","Tomás"];
const last = ["Pérez","Soto","Muñoz","Rojas","Díaz","Vega","Castro","Reyes","Flores","Tapia"];
export const drivers: Driver[] = Array.from({ length: 20 }, (_, i) => ({
  id: `d${i + 1}`, name: `${first[i % 10]} ${last[(i + 3) % 10]}`,
  rut: `1${i}.${200 + i}.${300 + i}-${i % 10}`, license: `A-${4 + (i % 2)}`,
  phone: `+569 ${2000 + i}0000`,
  status: (["en_ruta","disponible","descanso"] as const)[i % 3], branchId: `b${(i % 3) + 1}`,
}));
