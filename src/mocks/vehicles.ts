import type { Vehicle, VehicleStatus } from "./types";
const brands = [["Volvo","FH"],["Scania","R450"],["Mercedes","Actros"],["Freightliner","Cascadia"]];
const statuses: VehicleStatus[] = ["en_ruta","disponible","mantenimiento"];
export const vehicles: Vehicle[] = Array.from({ length: 30 }, (_, i) => {
  const [brand, model] = brands[i % brands.length];
  return {
    id: `v${i + 1}`, plate: `${["AB","CD","EF","GH"][i % 4]}-${1000 + i}`,
    type: i % 5 === 0 ? "Tracto" : "Camión", brand, model, year: 2018 + (i % 7),
    status: statuses[i % 3], capacityKg: 12000 + (i % 4) * 6000,
    branchId: `b${(i % 3) + 1}`,
  };
});
