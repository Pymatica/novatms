import type { Invoice, InvoiceStatus } from "./types";
import { orders } from "./orders";

const statuses: InvoiceStatus[] = ["pagada", "pendiente", "vencida"];

// Las facturas se derivan de las órdenes entregadas (que ya tienen costos).
export const invoices: Invoice[] = orders
  .filter((o) => o.status === "entregada")
  .map((o, i) => {
    const net = o.cost.total;
    const iva = Math.round(net * 0.19);
    return {
      id: `f${i + 1}`, code: `FAC-2026-${String(i + 1).padStart(4, "0")}`,
      orderId: o.id, orderCode: o.code, customerId: o.customerId, customerName: o.customerName,
      issuedAt: `2026-06-${String((i % 15) + 1).padStart(2, "0")}T10:00:00Z`,
      dueDate: `2026-07-${String((i % 15) + 1).padStart(2, "0")}T10:00:00Z`,
      status: statuses[i % statuses.length], net, iva, total: net + iva, branchId: o.branchId,
    };
  });
