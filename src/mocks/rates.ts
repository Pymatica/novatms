import type { Rate } from "./types";

const lanes = [
  ["Santiago", "Valparaíso"], ["Santiago", "Concepción"], ["Valparaíso", "La Serena"],
  ["Santiago", "Temuco"], ["Concepción", "Temuco"], ["Santiago", "Rancagua"],
];
const vtypes = ["Camión", "Tracto", "Refrigerado"];

export const rates: Rate[] = lanes.flatMap((lane, i) =>
  vtypes.map((vt, j) => {
    const idx = i * vtypes.length + j;
    return {
      id: `rt${idx + 1}`, code: `TAR-${String(idx + 1).padStart(3, "0")}`,
      origin: lane[0], destination: lane[1], vehicleType: vt,
      pricePerKm: 800 + j * 250 + (i % 3) * 60,
      baseFee: 50000 + j * 20000,
      minCharge: 120000 + j * 30000,
      validFrom: "2026-01-01", validTo: "2026-12-31",
      active: idx % 5 !== 0,
    };
  }),
);
