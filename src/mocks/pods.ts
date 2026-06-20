import type { PodDocument, PodStatus } from "./types";
import { trips } from "./trips";
import { orders } from "./orders";

// Sólo viajes completados tienen POD
const completedTrips = trips.filter((t) => t.status === "completado");

const RECEIVERS = [
  { name: "Carlos Fuentes", rut: "12.345.678-9" },
  { name: "María González", rut: "9.876.543-2" },
  { name: "Roberto Díaz",   rut: "15.432.109-K" },
  { name: "Ana Martínez",   rut: "11.223.344-5" },
  { name: "Jorge Pérez",    rut: "8.765.432-1" },
];

const STATUSES: PodStatus[] = ["conforme", "conforme", "conforme", "parcial", "rechazada"];

function addMinutes(iso: string, min: number): string {
  return new Date(new Date(iso).getTime() + min * 60_000).toISOString();
}

export const pods: PodDocument[] = completedTrips.map((trip, i) => {
  const order = orders.find((o) => o.id === trip.orderId);
  const receiver = RECEIVERS[i % RECEIVERS.length];
  const status: PodStatus = STATUSES[i % STATUSES.length];
  const deliveredAt = trip.completedAt ?? addMinutes(trip.plannedAt, 300);
  const unitsOrdered = order?.cargo.units ?? 10;
  const unitsDelivered = status === "conforme" ? unitsOrdered
    : status === "parcial" ? Math.max(1, Math.floor(unitsOrdered * 0.8))
    : 0;

  return {
    id: `pod-${trip.id}`,
    tripId: trip.id,
    orderId: trip.orderId,
    status,
    receiverName: receiver.name,
    receiverRut: receiver.rut,
    deliveredAt,
    signatureDataUrl: status !== "rechazada" ? "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" : undefined,
    photoUrls: status !== "rechazada" ? [`/mock/pod-photo-${i + 1}.jpg`] : [],
    observations: status === "parcial"
      ? `${unitsOrdered - unitsDelivered} unidades con daño visible en embalaje. Recepción parcial acordada con cliente.`
      : status === "rechazada"
      ? "Cliente rechaza entrega por incumplimiento de temperatura. Carga retorna a bodega."
      : undefined,
    rejectionReason: status === "rechazada" ? "Temperatura fuera de rango — cadena de frío comprometida" : undefined,
    unitsDelivered,
    unitsOrdered,
    createdAt: addMinutes(deliveredAt, 5),
    createdBy: "Operador",
    invoiceId: status === "conforme" || status === "parcial" ? `inv-${i + 1}` : undefined,
  };
});

// Mutable copy for mutations
export const podsData: PodDocument[] = pods.map((p) => ({ ...p }));
