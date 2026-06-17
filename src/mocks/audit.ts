import type { AuditEntry } from "./types";

const auditUsers = ["admin@tms.local", "operador@tms.local", "planificador@tms.local"];
const actions = ["Creó", "Editó", "Eliminó", "Aprobó", "Inició sesión"];
const modules = ["Órdenes", "Viajes", "Clientes", "Tarifas", "Facturación", "Vehículos"];

export const auditEntries: AuditEntry[] = Array.from({ length: 30 }, (_, i) => ({
  id: `au${i + 1}`,
  user: auditUsers[i % auditUsers.length],
  action: actions[i % actions.length],
  module: modules[i % modules.length],
  detail: `${modules[i % modules.length]} #${1000 + i}`,
  timestamp: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T${String(8 + (i % 10)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
}));
