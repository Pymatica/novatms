import type { TollPassage } from "./types";
import { vehicles } from "./vehicles";

const NAMES = ["Peaje Angostura", "Peaje Lampa", "Peaje Las Vegas", "Peaje Quinta", "Peaje Río Maipo", "Peaje Pichidegua", "Peaje Lo Prado"];

// 4 pasadas por vehículo (primeros 16) en el último mes.
export const tollPassages: TollPassage[] = vehicles.slice(0, 16).flatMap((v, vi) =>
  Array.from({ length: 4 }, (_, j) => {
    const daysAgo = j * 7 + (vi % 4);
    const date = new Date(Date.UTC(2026, 5, 17) - daysAgo * 86_400_000).toISOString().slice(0, 19) + "Z";
    return {
      id: `tp-${v.id}-${j}`,
      vehicleId: v.id,
      plate: v.plate,
      tollName: NAMES[(vi + j) % NAMES.length],
      date,
      amount: 3500 + ((vi + j) % 6) * 1200,
    };
  }),
);
