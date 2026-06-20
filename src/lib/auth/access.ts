import type { Role } from "@/mocks/types";

// Mapa de acceso por ruta → roles permitidos.
// Debe mantenerse alineado con la protección del backend (requireRole).
export const ROUTE_ACCESS: Record<string, Role[]> = {
  "/":              ["admin", "operador", "planificador", "finanzas"],
  // Operación
  "/orders":        ["admin", "operador"],
  "/trips":         ["admin", "operador", "planificador"],
  "/tracking":      ["admin", "operador"],
  "/incidents":     ["admin", "operador"],
  "/control-tower": ["admin", "operador"],
  // Planificación + flota
  "/planning":      ["admin", "planificador"],
  "/tendering":     ["admin", "planificador"],
  "/optimization":  ["admin", "planificador"],
  "/vehicles":      ["admin", "planificador"],
  "/drivers":       ["admin", "planificador"],
  "/maintenance":   ["admin", "planificador"],
  "/fuel":          ["admin", "planificador"],
  "/tires":         ["admin", "planificador"],
  "/tolls":         ["admin", "planificador"],
  // Comercial + finanzas
  "/customers":     ["admin", "operador", "finanzas"],
  "/carriers":      ["admin", "planificador", "finanzas"],
  "/rates":         ["admin", "finanzas"],
  "/contracts":     ["admin", "finanzas"],
  "/invoices":      ["admin", "finanzas"],
  "/liquidations":  ["admin", "finanzas"],
  "/reports":       ["admin", "finanzas"],
  // Solo admin
  "/settings":      ["admin"],
  "/security":      ["admin"],
  "/audit":         ["admin"],
};

/** ¿El rol puede acceder a la ruta? Resuelve por el prefijo más largo que matchee. */
export function canAccess(role: Role | string | undefined, path: string): boolean {
  if (!role) return false;
  const match = Object.keys(ROUTE_ACCESS)
    .filter((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")))
    .sort((a, b) => b.length - a.length)[0];
  if (!match) return true; // rutas no mapeadas → permitidas
  return ROUTE_ACCESS[match].includes(role as Role);
}
