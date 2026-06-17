import type { Company } from "./types";
export const company: Company = {
  id: "c1", name: "NovaTrans Logística S.A.", rut: "76.123.456-7",
  branches: [
    { id: "b1", name: "Casa Matriz", city: "Santiago" },
    { id: "b2", name: "Sucursal Valparaíso", city: "Valparaíso" },
    { id: "b3", name: "Sucursal Concepción", city: "Concepción" },
  ],
};
