import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice, TripLiquidation, PodDocument, Trip } from "@/mocks/types";

const clp = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n ?? 0);
const fdate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("es-CL", { day: "2-digit", month: "long", year: "numeric" }) : "—";

const PRIMARY: [number, number, number] = [37, 99, 235];

/** Membrete común NovaTMS. Devuelve la coordenada Y donde continuar. */
function header(doc: jsPDF, title: string, subtitle: string): number {
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18).setFont("helvetica", "bold");
  doc.text("NovaTMS", 14, 13);
  doc.setFontSize(9).setFont("helvetica", "normal");
  doc.text("Transportation Management System", 14, 19);
  doc.setFontSize(13).setFont("helvetica", "bold");
  doc.text(title, doc.internal.pageSize.getWidth() - 14, 13, { align: "right" });
  doc.setFontSize(9).setFont("helvetica", "normal");
  doc.text(subtitle, doc.internal.pageSize.getWidth() - 14, 19, { align: "right" });
  doc.setTextColor(15, 23, 42);
  return 40;
}

function kv(doc: jsPDF, rows: [string, string][], y: number): number {
  doc.setFontSize(10);
  rows.forEach(([k, v], i) => {
    const yy = y + i * 6;
    doc.setFont("helvetica", "bold").text(k, 14, yy);
    doc.setFont("helvetica", "normal").text(v, 70, yy);
  });
  return y + rows.length * 6 + 4;
}

function footer(doc: jsPDF) {
  const h = doc.internal.pageSize.getHeight();
  doc.setFontSize(8).setTextColor(120, 120, 120);
  doc.text(`Generado por NovaTMS · ${new Date().toLocaleString("es-CL")}`, 14, h - 8);
}

// ─── Factura ────────────────────────────────────────────────────────────────
export function invoicePdf(inv: Invoice) {
  const doc = new jsPDF();
  let y = header(doc, "FACTURA", inv.code ?? inv.id);
  y = kv(doc, [
    ["Cliente:", inv.customerName],
    ["Orden:", inv.orderCode ?? "—"],
    ["Emisión:", fdate(inv.issuedAt)],
    ["Vencimiento:", `${fdate(inv.dueDate)} (${inv.paymentTermDays} días)`],
    ["Estado:", inv.status.toUpperCase()],
    ...(inv.paidAt ? [["Pagada el:", fdate(inv.paidAt)] as [string, string]] : []),
  ], y);

  autoTable(doc, {
    startY: y + 2,
    head: [["Descripción", "Cant.", "P. Unitario", "Monto"]],
    body: (inv.items ?? []).map((it) => [it.description, String(it.quantity), clp(it.unitPrice), clp(it.amount)]),
    headStyles: { fillColor: PRIMARY },
    columnStyles: { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right" } },
    foot: [
      ["", "", "Neto", clp(inv.net)],
      ["", "", "IVA (19%)", clp(inv.iva)],
      ["", "", "TOTAL", clp(inv.total)],
    ],
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
  });
  footer(doc);
  doc.save(`Factura-${inv.code ?? inv.id}.pdf`);
}

// ─── Liquidación ──────────────────────────────────────────────────────────────
export function liquidationPdf(liq: TripLiquidation, trip?: Trip | null) {
  const doc = new jsPDF();
  let y = header(doc, "LIQUIDACIÓN DE VIAJE", trip?.code ?? liq.tripId);
  y = kv(doc, [
    ["Viaje:", trip?.code ?? liq.tripId],
    ["Ruta:", trip ? `${trip.originCity ?? "—"} → ${trip.destinationCity ?? "—"}` : "—"],
    ["Vehículo:", trip?.vehiclePlate ?? "—"],
    ["Conductor:", trip?.driverName ?? "—"],
    ["Estado:", liq.status.toUpperCase()],
  ], y);

  autoTable(doc, {
    startY: y + 2,
    head: [["Categoría", "Descripción", "Fecha", "Monto"]],
    body: (liq.expenses ?? []).map((e) => [e.category, e.description, fdate(e.date), clp(e.amount)]),
    headStyles: { fillColor: PRIMARY },
    columnStyles: { 3: { halign: "right" } },
  });

  const afterY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  kv(doc, [
    ["Ingreso (tarifa):", clp(liq.revenue)],
    ["Costo planificado:", clp(liq.plannedCost)],
    ["Costo real:", clp(liq.realCost)],
    ["Varianza:", `${clp(liq.variance)} (${liq.variancePct}%)`],
    ["Margen:", `${clp(liq.margin)} (${liq.marginPct}%)`],
  ], afterY);
  footer(doc);
  doc.save(`Liquidacion-${trip?.code ?? liq.tripId}.pdf`);
}

// ─── POD (Prueba de Entrega) ───────────────────────────────────────────────────
export function podPdf(pod: PodDocument, trip?: Trip | null) {
  const doc = new jsPDF();
  let y = header(doc, "PRUEBA DE ENTREGA", trip?.code ?? pod.tripId);
  y = kv(doc, [
    ["Viaje:", trip?.code ?? pod.tripId],
    ["Ruta:", trip ? `${trip.originCity ?? "—"} → ${trip.destinationCity ?? "—"}` : "—"],
    ["Vehículo:", trip?.vehiclePlate ?? "—"],
    ["Conductor:", trip?.driverName ?? "—"],
    ["Estado:", pod.status.toUpperCase()],
    ["Recibido por:", pod.receiverName],
    ["RUT receptor:", pod.receiverRut ?? "—"],
    ["Entregado el:", fdate(pod.deliveredAt)],
    ["Unidades:", `${pod.unitsDelivered} de ${pod.unitsOrdered}`],
  ], y);

  if (pod.observations) {
    doc.setFont("helvetica", "bold").text("Observaciones:", 14, y);
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(pod.observations, 180), 14, y + 6);
    y += 18;
  }
  if (pod.rejectionReason) {
    doc.setTextColor(220, 38, 38);
    doc.setFont("helvetica", "bold").text("Motivo de rechazo:", 14, y);
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(pod.rejectionReason, 180), 14, y + 6);
    doc.setTextColor(15, 23, 42);
    y += 18;
  }

  // Bloque de firma
  doc.setDrawColor(180).line(14, y + 24, 90, y + 24);
  doc.setFontSize(9).text(`Firma: ${pod.receiverName}`, 14, y + 30);
  footer(doc);
  doc.save(`POD-${trip?.code ?? pod.tripId}.pdf`);
}
