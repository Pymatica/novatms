import type { LatLng } from "@/lib/geo";

export interface DeliveryPoint { id: string; name: string; coord: LatLng; }

export const depot: DeliveryPoint = { id: "depot", name: "Depósito Quilicura", coord: [-33.367, -70.733] };

// Orden inicial deliberadamente no óptimo (zigzag por la RM) para demostrar la optimización.
export const deliveryStops: DeliveryPoint[] = [
  { id: "ds1", name: "Maipú", coord: [-33.516, -70.766] },
  { id: "ds2", name: "Las Condes", coord: [-33.409, -70.568] },
  { id: "ds3", name: "Puente Alto", coord: [-33.611, -70.575] },
  { id: "ds4", name: "Pudahuel", coord: [-33.443, -70.747] },
  { id: "ds5", name: "La Florida", coord: [-33.552, -70.598] },
  { id: "ds6", name: "Providencia", coord: [-33.426, -70.619] },
  { id: "ds7", name: "San Bernardo", coord: [-33.592, -70.699] },
  { id: "ds8", name: "Ñuñoa", coord: [-33.456, -70.597] },
];
