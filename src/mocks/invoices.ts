import type { Invoice, InvoiceStatus, InvoiceLineItem } from "./types";
import { orders } from "./orders";
import { customers } from "./customers";

// Delivered orders generate invoices
const deliveredOrders = orders.filter((o) => o.status === "entregada");

// Payment days mix — some prompt (day 5), some late (day 45+), some unpaid
const PAID_OFFSET_DAYS = [5, 12, 3, 28, 8, 45, 15, 62, 7, 20];

// Issue dates spread across May-June 2026; due dates = issued + paymentTermDays
function addDays(base: string, days: number): string {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10) + "T10:00:00Z";
}

const NOTES: (string | undefined)[] = [
  "Factura sujeta a condiciones del contrato vigente.",
  undefined,
  "Incluye recargo por servicios de carga/descarga.",
  undefined,
  "Condición especial negociada: 15 días adicionales por volumen.",
  undefined,
];

export const invoices: Invoice[] = deliveredOrders.map((o, i) => {
  const customer = customers.find((c) => c.id === o.customerId);
  const paymentTermDays = customer?.paymentDays ?? 30;

  const issuedAt = `2026-${i < 5 ? "05" : "06"}-${String((i % 20) + 1).padStart(2, "0")}T10:00:00Z`;
  const dueDate  = addDays(issuedAt, paymentTermDays);

  const statusCycle: InvoiceStatus[] = ["pagada", "pendiente", "vencida"];
  const status: InvoiceStatus = statusCycle[i % statusCycle.length];

  const paidOffset = PAID_OFFSET_DAYS[i % PAID_OFFSET_DAYS.length];
  const paidAt = status === "pagada" ? addDays(issuedAt, paidOffset) : undefined;

  const net = o.cost.total;
  const iva = Math.round(net * 0.19);

  // Build line items from order cost breakdown
  const items: InvoiceLineItem[] = [
    {
      description: `Flete ${o.origin} → ${o.destination}`,
      quantity: 1,
      unitPrice: o.cost.freight,
      amount: o.cost.freight,
    },
  ];
  if (o.cost.tolls > 0) {
    items.push({ description: "Peajes y tag autopista", quantity: 1, unitPrice: o.cost.tolls, amount: o.cost.tolls });
  }
  if (o.cost.fuel > 0) {
    items.push({ description: "Ajuste combustible (diesel)", quantity: 1, unitPrice: o.cost.fuel, amount: o.cost.fuel });
  }
  if (o.cost.other > 0) {
    items.push({ description: "Servicios adicionales / maniobras", quantity: 1, unitPrice: o.cost.other, amount: o.cost.other });
  }

  return {
    id: `f${i + 1}`,
    code: `FAC-2026-${String(i + 1).padStart(4, "0")}`,
    orderId: o.id,
    orderCode: o.code,
    customerId: o.customerId,
    customerName: o.customerName,
    issuedAt,
    dueDate,
    status,
    net,
    iva,
    total: net + iva,
    branchId: o.branchId,
    paymentTermDays,
    paidAt,
    items,
    notes: NOTES[i % NOTES.length],
  };
});
