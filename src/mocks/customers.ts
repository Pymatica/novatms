import type { Customer, CustomerSegment } from "./types";

const CUSTOMERS_DATA: Array<{
  name: string; contact: string; industry: string;
  segment: CustomerSegment; paymentDays: number; creditLimit: number; since: string;
}> = [
  { name: "Comercial Andes S.A.",        contact: "Rodrigo Vásquez",   industry: "Comercio mayorista",     segment: "estratégico", paymentDays: 30,  creditLimit: 80_000_000,  since: "2019-03-15" },
  { name: "Distribuidora Pacífico Ltda.", contact: "Ana María Torres",  industry: "Distribución",           segment: "estratégico", paymentDays: 60,  creditLimit: 120_000_000, since: "2018-07-01" },
  { name: "Minera Norte S.A.",            contact: "Carlos Pizarro",    industry: "Minería",                segment: "estratégico", paymentDays: 30,  creditLimit: 200_000_000, since: "2020-01-10" },
  { name: "Agro Sur SpA",                 contact: "Isabel Rojas",      industry: "Agroindustria",          segment: "recurrente",  paymentDays: 60,  creditLimit: 40_000_000,  since: "2021-04-22" },
  { name: "Retail Central S.A.",          contact: "Marco Herrera",     industry: "Retail",                 segment: "estratégico", paymentDays: 30,  creditLimit: 90_000_000,  since: "2019-09-05" },
  { name: "Frigorífico Bío Bío Ltda.",    contact: "Patricia Soto",     industry: "Alimentos refrigerados", segment: "recurrente",  paymentDays: 30,  creditLimit: 55_000_000,  since: "2021-11-18" },
  { name: "Cementos Maipo S.A.",          contact: "Jorge Fuentes",     industry: "Construcción",           segment: "recurrente",  paymentDays: 60,  creditLimit: 65_000_000,  since: "2022-02-03" },
  { name: "Textil Ñuble SpA",             contact: "Carolina Muñoz",    industry: "Textil",                 segment: "ocasional",   paymentDays: 90,  creditLimit: 15_000_000,  since: "2023-05-30" },
  { name: "Pesquera Costa Verde S.A.",    contact: "Felipe Araya",      industry: "Pesca",                  segment: "recurrente",  paymentDays: 30,  creditLimit: 50_000_000,  since: "2020-08-14" },
  { name: "Viña Colchagua Ltda.",         contact: "Valentina Pérez",   industry: "Vitivinicultura",        segment: "recurrente",  paymentDays: 60,  creditLimit: 35_000_000,  since: "2021-06-09" },
  { name: "Forestal Arauco S.A.",         contact: "Sebastián Morales", industry: "Forestal",               segment: "estratégico", paymentDays: 30,  creditLimit: 150_000_000, since: "2018-11-20" },
  { name: "Acero del Maule Ltda.",        contact: "Daniela Castro",    industry: "Metalurgia",             segment: "recurrente",  paymentDays: 60,  creditLimit: 45_000_000,  since: "2022-07-12" },
  { name: "Lácteos Osorno S.A.",          contact: "Alejandro Vega",    industry: "Lácteos",                segment: "recurrente",  paymentDays: 30,  creditLimit: 40_000_000,  since: "2021-03-28" },
  { name: "Frutas Curicó SpA",            contact: "Lorena Díaz",       industry: "Fruticultura",           segment: "ocasional",   paymentDays: 90,  creditLimit: 12_000_000,  since: "2023-10-05" },
  { name: "Químicos Lampa Ltda.",         contact: "Ramón González",    industry: "Química",                segment: "ocasional",   paymentDays: 60,  creditLimit: 20_000_000,  since: "2023-01-15" },
];

const cities = ["Santiago", "Valparaíso", "Concepción", "La Serena", "Temuco"];

export const customers: Customer[] = CUSTOMERS_DATA.map((d, i) => ({
  id: `cu${i + 1}`,
  name: d.name,
  rut: `${70 + i}.${(100 + i * 17) % 999}.${(200 + i * 31) % 999}-${i % 10}`,
  contact: d.contact,
  email: `${d.contact.split(" ")[0].toLowerCase()}@${d.name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "")}.cl`,
  phone: `+562 ${2200 + i * 3}${String(i * 7).padStart(4, "0")}`,
  city: cities[i % cities.length],
  activeOrders: (i * 3) % 7,
  segment: d.segment,
  paymentDays: d.paymentDays,
  creditLimit: d.creditLimit,
  since: d.since,
  industry: d.industry,
}));
