import type { Contract, ContractStatus } from "./types";
import { customers } from "./customers";
import { carriers } from "./carriers";
import { rates } from "./rates";

const statuses: ContractStatus[] = ["vigente", "por_vencer", "vencido", "borrador"];
const parties = [
  ...customers.slice(0, 6).map((c) => ({ type: "cliente" as const, id: c.id, name: c.name })),
  ...carriers.slice(0, 4).map((c) => ({ type: "transportista" as const, id: c.id, name: c.name })),
];

export const contracts: Contract[] = parties.map((p, i) => ({
  id: `ct${i + 1}`, code: `CON-2026-${String(i + 1).padStart(3, "0")}`,
  partyType: p.type, partyId: p.id, partyName: p.name,
  startDate: `2026-0${(i % 9) + 1}-01`, endDate: `2027-0${(i % 9) + 1}-01`,
  status: statuses[i % statuses.length],
  annualValue: 24000000 + (i % 6) * 8000000,
  rateIds: rates.slice(i % 5, (i % 5) + 3).map((r) => r.id),
}));
