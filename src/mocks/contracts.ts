import type { Contract, ContractStatus, ContractClause } from "./types";
import { customers } from "./customers";
import { carriers } from "./carriers";
import { rates } from "./rates";

const STATUSES: ContractStatus[] = ["vigente", "por_vencer", "vencido", "borrador"];

const STANDARD_CLAUSES: ContractClause[] = [
  { title: "Tiempo de tránsito", description: "El transportista se compromete a cumplir los tiempos de entrega acordados por ruta. Retrasos superiores a 4 horas deben ser notificados al cliente." },
  { title: "Responsabilidad por carga", description: "El transportista es responsable de la carga desde la carga hasta la entrega. Daños deben reportarse dentro de 24 horas de detectados." },
  { title: "Facturación", description: "Facturación mensual en base a viajes completados. Plazo de pago: 30 días fecha factura. Mora: 2% mensual sobre saldo vencido." },
];
const FRIO_CLAUSES: ContractClause[] = [
  { title: "Cadena de frío", description: "Temperatura de transporte entre -18°C y -20°C para congelados; entre 0°C y 4°C para refrigerados. Registro continuo obligatorio." },
  { title: "Certificación sanitaria", description: "Vehículos deben contar con revisión sanitaria vigente del SEREMI de Salud. Se exige inspección semestral." },
];
const INTERNACIONAL_CLAUSES: ContractClause[] = [
  { title: "Documentación aduanera", description: "El exportador provee DUS/DUS electrónico con 48 horas de anticipación. Demoras por documentación incompleta son de cargo del exportador." },
  { title: "Seguros internacionales", description: "Seguro todo riesgo de carga contratado por el transportista. Monto mínimo asegurado equivalente al 110% del valor de la mercancía." },
];

const CLIENT_CONTACTS = [
  { name: "Ana Morales", email: "a.morales@{domain}" },
  { name: "Felipe Rojas", email: "f.rojas@{domain}" },
  { name: "Camila Soto", email: "c.soto@{domain}" },
  { name: "Diego Vargas", email: "d.vargas@{domain}" },
  { name: "Patricia Muñoz", email: "p.munoz@{domain}" },
  { name: "Rodrigo Fuentes", email: "r.fuentes@{domain}" },
];
const CARRIER_CONTACTS = [
  { name: "Javier Ibáñez", email: "j.ibanez@{domain}" },
  { name: "Marcela Torres", email: "m.torres@{domain}" },
  { name: "Luis Espinoza", email: "l.espinoza@{domain}" },
  { name: "Valentina Ríos", email: "v.rios@{domain}" },
];

function toDomain(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "").replace(/[áéíóú]/g, (c) =>
    ({ á: "a", é: "e", í: "i", ó: "o", ú: "u" }[c] ?? c)
  ).slice(0, 12) + ".cl";
}

const clientParties = customers.slice(0, 8).map((c, i) => {
  const contact = CLIENT_CONTACTS[i % CLIENT_CONTACTS.length];
  const domain = toDomain(c.name);
  return {
    type: "cliente" as const,
    id: c.id,
    name: c.name,
    contactName: contact.name,
    contactEmail: contact.email.replace("{domain}", domain),
    hasFrio: c.segment === "premium",
  };
});

const carrierParties = carriers.slice(0, 5).map((c, i) => {
  const contact = CARRIER_CONTACTS[i % CARRIER_CONTACTS.length];
  const domain = toDomain(c.name);
  return {
    type: "transportista" as const,
    id: c.id,
    name: c.name,
    contactName: contact.name,
    contactEmail: contact.email.replace("{domain}", domain),
    hasFrio: c.specialties?.includes("Carga refrigerada") ?? false,
  };
});

const allParties = [...clientParties, ...carrierParties];

// SLA targets by party type — carriers have tighter OTIFs contractually
const SLA_TARGETS = [95, 92, 90, 95, 97, 90, 93, 95, 92, 95, 90, 97, 93];
const PENALTY_PCT = [3, 2, 5, 3, 2, 4, 3, 5, 2, 3, 4, 2, 3];

export const contracts: Contract[] = allParties.map((p, i) => {
  const startMonth = (i % 6) + 1;
  const startYear  = i < 8 ? 2026 : 2025;
  const endYear    = startYear + 1;
  const startDate  = `${startYear}-${String(startMonth).padStart(2, "0")}-01`;
  const endDate    = `${endYear}-${String(startMonth).padStart(2, "0")}-01`;

  const overrideStatuses: Record<number, ContractStatus> = {
    3: "por_vencer",
    7: "vencido",
    9: "borrador",
    11: "vencido",
  };
  const status: ContractStatus = overrideStatuses[i] ?? STATUSES[i % 2 === 0 ? 0 : 1];

  const annualValue = (20_000_000 + (i % 6) * 8_000_000) * (p.type === "transportista" ? 1.4 : 1);
  const rateSlice = rates.slice(i % 8, (i % 8) + 3).map((r) => r.id);

  let clauses = [...STANDARD_CLAUSES];
  if (p.hasFrio) clauses = [...clauses, ...FRIO_CLAUSES];
  if (p.type === "transportista" && i > 8) clauses = [...clauses, ...INTERNACIONAL_CLAUSES];

  const monthlyCap = p.type === "cliente" ? annualValue / 12 * 1.3 : undefined;

  return {
    id: `ct${i + 1}`,
    code: `CON-${startYear}-${String(i + 1).padStart(3, "0")}`,
    partyType: p.type,
    partyId: p.id,
    partyName: p.name,
    startDate,
    endDate,
    status,
    annualValue: Math.round(annualValue),
    rateIds: rateSlice,
    signedAt: status !== "borrador" ? `${startYear}-${String(startMonth).padStart(2, "0")}-05` : undefined,
    contactName: p.contactName,
    contactEmail: p.contactEmail,
    slaOtifTarget: SLA_TARGETS[i % SLA_TARGETS.length],
    penaltyPercentage: PENALTY_PCT[i % PENALTY_PCT.length],
    monthlyCap,
    clauses,
    notes: i % 4 === 0 ? "Contrato estratégico — requiere aprobación de gerencia para modificaciones." : undefined,
  };
});
