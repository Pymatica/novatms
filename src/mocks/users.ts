import type { User } from "./types";
export const users: User[] = [
  { id: "u1", name: "Ana Admin", email: "admin@tms.local", role: "super_admin", branchId: "b1" },
  { id: "u2", name: "Oscar Operador", email: "operador@tms.local", role: "operador", branchId: "b1" },
  { id: "u3", name: "Paula Planificadora", email: "planificador@tms.local", role: "planificador", branchId: "b2" },
];
