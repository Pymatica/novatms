import type { LatLng } from "@/lib/geo";

export interface DeliveryPoint { id: string; name: string; coord: LatLng; }

export interface DeliveryScenario {
  id: string;
  label: string;
  description: string;
  depot: DeliveryPoint;
  stops: DeliveryPoint[];
}

// ── Escenario 1: Metro RM — 8 paradas en zigzag deliberado ──────────────────
export const depot: DeliveryPoint = { id: "depot", name: "Depósito Quilicura", coord: [-33.367, -70.733] };

export const deliveryStops: DeliveryPoint[] = [
  { id: "ds1", name: "Maipú",        coord: [-33.516, -70.766] },
  { id: "ds2", name: "Las Condes",   coord: [-33.409, -70.568] },
  { id: "ds3", name: "Puente Alto",  coord: [-33.611, -70.575] },
  { id: "ds4", name: "Pudahuel",     coord: [-33.443, -70.747] },
  { id: "ds5", name: "La Florida",   coord: [-33.552, -70.598] },
  { id: "ds6", name: "Providencia",  coord: [-33.426, -70.619] },
  { id: "ds7", name: "San Bernardo", coord: [-33.592, -70.699] },
  { id: "ds8", name: "Ñuñoa",        coord: [-33.456, -70.597] },
];

// ── Escenario 2: RM Extendida — 12 paradas, área más grande ─────────────────
const depotRMExt: DeliveryPoint = { id: "depot-ext", name: "Depósito Renca", coord: [-33.397, -70.741] };

const stopsRMExt: DeliveryPoint[] = [
  { id: "re1",  name: "Maipú Centro",     coord: [-33.510, -70.770] },
  { id: "re2",  name: "Las Condes Alto",  coord: [-33.395, -70.540] },
  { id: "re3",  name: "Puente Alto Sur",  coord: [-33.636, -70.576] },
  { id: "re4",  name: "Pudahuel Este",    coord: [-33.451, -70.729] },
  { id: "re5",  name: "La Florida",       coord: [-33.578, -70.594] },
  { id: "re6",  name: "Providencia",      coord: [-33.426, -70.619] },
  { id: "re7",  name: "San Bernardo",     coord: [-33.599, -70.699] },
  { id: "re8",  name: "Ñuñoa",            coord: [-33.456, -70.597] },
  { id: "re9",  name: "Peñalolén",        coord: [-33.490, -70.535] },
  { id: "re10", name: "Renca",            coord: [-33.404, -70.738] },
  { id: "re11", name: "Lo Espejo",        coord: [-33.524, -70.734] },
  { id: "re12", name: "Macul",            coord: [-33.488, -70.606] },
];

// ── Escenario 3: Zona Sur — 6 paradas en el Gran Concepción ─────────────────
const depotSur: DeliveryPoint = {
  id: "depot-sur",
  name: "Centro Logístico Concepción",
  coord: [-36.820, -73.044],
};

const stopsSur: DeliveryPoint[] = [
  { id: "zs1", name: "Talcahuano",        coord: [-36.722, -73.117] },
  { id: "zs2", name: "Lota",              coord: [-37.091, -73.160] },
  { id: "zs3", name: "Chiguayante",       coord: [-36.921, -73.030] },
  { id: "zs4", name: "Coronel",           coord: [-37.025, -73.146] },
  { id: "zs5", name: "Hualpén",           coord: [-36.774, -73.110] },
  { id: "zs6", name: "San Pedro de la Paz", coord: [-36.860, -73.100] },
];

// ── Registro central ─────────────────────────────────────────────────────────
export const SCENARIOS: Record<string, DeliveryScenario> = {
  "metro-rm": {
    id: "metro-rm",
    label: "Metro RM",
    description: "8 paradas en comunas de Santiago — zigzag deliberado",
    depot,
    stops: deliveryStops,
  },
  "rm-extendida": {
    id: "rm-extendida",
    label: "RM Extendida",
    description: "12 paradas en área metropolitana ampliada",
    depot: depotRMExt,
    stops: stopsRMExt,
  },
  "zona-sur": {
    id: "zona-sur",
    label: "Zona Sur",
    description: "6 paradas en el Gran Concepción",
    depot: depotSur,
    stops: stopsSur,
  },
};

export const SCENARIO_IDS = Object.keys(SCENARIOS) as (keyof typeof SCENARIOS)[];
