import type { Carrier } from "./types";
const names = ["TransAndes Ltda.", "Cargo Express S.A.", "Fletes del Sur", "Logística Pacífico", "RutaSegura SpA", "Camiones Bío Bío", "TransPatagonia", "Andina Cargo"];
export const carriers: Carrier[] = names.map((name, i) => ({
  id: `ca${i + 1}`, name, rut: `8${i}.${100 + i}.${200 + i}-${i % 10}`,
  contact: `Contacto ${i + 1}`, email: `contacto@${name.split(" ")[0].toLowerCase()}.cl`,
  phone: `+569 ${5000 + i}0000`, city: ["Santiago", "Valparaíso", "Concepción", "Temuco"][i % 4],
  vehicles: 8 + (i * 5) % 40, rating: 3.5 + (i % 3) * 0.5,
}));
