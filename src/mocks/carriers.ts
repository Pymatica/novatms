import type { Carrier } from "./types";

export const carriers: Carrier[] = [
  {
    id: "ca1", name: "TransAndes Ltda.", rut: "76.421.800-5",
    contact: "Carlos Venegas", email: "cvenegas@transandes.cl", phone: "+56 2 2345 6789",
    city: "Santiago", vehicles: 42, rating: 4.7, status: "activo",
    specialties: ["carga general", "frigorífico"], zones: ["Zona Norte", "Zona Centro"],
    since: "2019-03-01", otif: 94,
  },
  {
    id: "ca2", name: "Cargo Express S.A.", rut: "76.882.310-K",
    contact: "Marisol Fuentes", email: "mfuentes@cargoexpress.cl", phone: "+56 2 2987 4321",
    city: "Santiago", vehicles: 28, rating: 4.4, status: "activo",
    specialties: ["carga general", "sobredimensionada"], zones: ["Zona Centro", "Zona Sur"],
    since: "2020-06-15", otif: 91,
  },
  {
    id: "ca3", name: "Fletes del Sur SpA", rut: "77.104.220-3",
    contact: "Rodrigo Muñoz", email: "romunoz@fletesdelsur.cl", phone: "+56 41 275 3300",
    city: "Concepción", vehicles: 18, rating: 4.2, status: "activo",
    specialties: ["graneles", "carga general"], zones: ["Zona Sur", "Biobío"],
    since: "2021-01-10", otif: 89,
  },
  {
    id: "ca4", name: "Logística Pacífico Ltda.", rut: "76.558.900-7",
    contact: "Ana Sepúlveda", email: "asepulveda@logpacifico.cl", phone: "+56 32 222 9900",
    city: "Valparaíso", vehicles: 35, rating: 4.6, status: "activo",
    specialties: ["contenedores", "carga general"], zones: ["Puerto", "Zona Centro"],
    since: "2018-09-01", otif: 93,
  },
  {
    id: "ca5", name: "RutaSegura SpA", rut: "77.333.450-2",
    contact: "Felipe Contreras", email: "fcontreras@rutasegura.cl", phone: "+56 45 261 7755",
    city: "Temuco", vehicles: 12, rating: 3.8, status: "en_evaluación",
    specialties: ["peligrosa", "carga general"], zones: ["La Araucanía", "Zona Sur"],
    since: "2023-02-20", otif: 82,
  },
  {
    id: "ca6", name: "Camiones Biobío S.A.", rut: "76.791.660-1",
    contact: "Jorge Peña", email: "jpena@camionesbiobio.cl", phone: "+56 41 243 8800",
    city: "Concepción", vehicles: 22, rating: 4.0, status: "activo",
    specialties: ["graneles", "frigorífico"], zones: ["Biobío", "Zona Sur", "Zona Centro"],
    since: "2020-11-01", otif: 88,
  },
  {
    id: "ca7", name: "TransPatagonia Ltda.", rut: "76.210.880-9",
    contact: "Verónica Lagos", email: "vlagos@transpatagonia.cl", phone: "+56 67 251 4422",
    city: "Coyhaique", vehicles: 8, rating: 3.5, status: "suspendido",
    specialties: ["carga general"], zones: ["Zona Austral"],
    since: "2022-04-15", otif: 75,
  },
  {
    id: "ca8", name: "Andina Cargo SpA", rut: "77.047.130-6",
    contact: "Sebastián Torres", email: "storres@andinacargo.cl", phone: "+56 2 2611 5544",
    city: "Santiago", vehicles: 55, rating: 4.8, status: "activo",
    specialties: ["carga general", "sobredimensionada", "contenedores"], zones: ["Nacional"],
    since: "2017-05-01", otif: 96,
  },
  {
    id: "ca9", name: "Norte Freight Ltda.", rut: "76.663.770-4",
    contact: "Patricia Díaz", email: "pdiaz@nortefreight.cl", phone: "+56 55 241 6677",
    city: "Antofagasta", vehicles: 19, rating: 4.3, status: "activo",
    specialties: ["peligrosa", "minería", "carga general"], zones: ["Zona Norte", "Atacama"],
    since: "2019-07-15", otif: 90,
  },
  {
    id: "ca10", name: "Express Centro S.A.", rut: "76.955.220-8",
    contact: "Roberto Araya", email: "raraya@expresscentro.cl", phone: "+56 72 221 3344",
    city: "Rancagua", vehicles: 14, rating: 4.1, status: "activo",
    specialties: ["frigorífico", "carga general"], zones: ["Zona Centro", "Metropolitana"],
    since: "2021-08-01", otif: 87,
  },
];
