import type { Kpi } from "./types";
export const kpis: Kpi[] = [
  { id: "otif", label: "OTIF", value: 94.2, unit: "%", trend: 1.8, target: 95 },
  { id: "fill", label: "Fill Rate", value: 97.1, unit: "%", trend: 0.5, target: 98 },
  { id: "cpk", label: "Coste / km", value: 820, unit: "$", trend: -2.3 },
  { id: "fleet", label: "Utilización Flota", value: 78.5, unit: "%", trend: 3.1, target: 85 },
  { id: "punct", label: "Entregas a Tiempo", value: 91.0, unit: "%", trend: -0.7, target: 95 },
  { id: "inc", label: "Incidencias Abiertas", value: 5, unit: "", trend: -1 },
];

export const deliveriesByDay = [
  { day: "Lun", entregas: 42, planificadas: 45 }, { day: "Mar", entregas: 51, planificadas: 50 },
  { day: "Mié", entregas: 38, planificadas: 44 }, { day: "Jue", entregas: 47, planificadas: 48 },
  { day: "Vie", entregas: 55, planificadas: 53 }, { day: "Sáb", entregas: 30, planificadas: 32 },
  { day: "Dom", entregas: 18, planificadas: 20 },
];
export const fleetStatus = [
  { name: "En ruta", value: 18 }, { name: "Disponible", value: 8 }, { name: "Mantenimiento", value: 4 },
];
