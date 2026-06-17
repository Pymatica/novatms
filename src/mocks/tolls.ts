import type { TollPassage } from "./types";
import { vehicles } from "./vehicles";

const names = ["Peaje Angostura", "Peaje Lampa", "Peaje Las Vegas", "Peaje Quinta", "Peaje Río Maipo"];

export const tollPassages: TollPassage[] = vehicles.slice(0, 28).map((v, i) => ({
  id: `tp${i + 1}`, vehicleId: v.id, plate: v.plate,
  tollName: names[i % names.length],
  date: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T11:00:00Z`,
  amount: 3500 + (i % 6) * 1200,
}));
