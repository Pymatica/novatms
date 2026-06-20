import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, FileText, User, Truck, AlertCircle, CheckCircle2, Send, Ban, Receipt, Loader2, Download } from "lucide-react";
import { invoicePdf } from "@/lib/pdf";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useInvoice, useOrder, useCustomer, useUpdateInvoiceStatus } from "@/lib/api/hooks";
import type { InvoiceStatus } from "@/mocks/types";
import {
  daysOverdue, daysUntilDue, agingBucket,
  STATUS_META, AGING_META,
  fmtClp, fmtDate,
} from "./invoice-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function InvoiceDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: invoice, isLoading } = useInvoice(id);
  const { data: order } = useOrder(invoice?.orderId ?? "");
  const { data: customer } = useCustomer(invoice?.customerId ?? "");
  const updateStatus = useUpdateInvoiceStatus();

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!invoice) return <p className="text-muted-foreground p-4">Factura no encontrada.</p>;

  const transition = async (status: InvoiceStatus, msg: string) => {
    try {
      await updateStatus.mutateAsync({ id: invoice.id, status });
      toast.success(msg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al actualizar la factura");
    }
  };
  const busy = updateStatus.isPending;

  const sm       = STATUS_META[invoice.status];
  const overdueBy = daysOverdue(invoice, NOW);
  const daysLeft  = daysUntilDue(invoice, NOW);
  const bucket    = invoice.status === "vencida" ? agingBucket(overdueBy) : null;
  const agMeta    = bucket ? AGING_META[bucket] : null;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/invoices")} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver
      </Button>

      <PageHeader
        title={invoice.code}
        subtitle={`${invoice.customerName} · ${invoice.orderCode}`}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => invoicePdf(invoice)}>
              <Download className="h-4 w-4 mr-1" />PDF
            </Button>
            <span className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
            </span>
          </div>
        }
      />

      {/* Alert banner */}
      {invoice.status === "vencida" && agMeta && (
        <div className="rounded-lg px-4 py-2.5 mb-4 text-sm font-medium flex items-center gap-2 bg-red-50 text-red-800 border border-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Factura vencida hace <strong className="mx-1">{overdueBy} días</strong> ({fmtDate(invoice.dueDate)}).
          <span className={cn("ml-1 px-2 py-0.5 rounded text-xs", agMeta.color, agMeta.bg)}>Rango {agMeta.label}</span>
        </div>
      )}
      {(invoice.status === "emitida" || invoice.status === "enviada") && daysLeft <= 7 && daysLeft >= 0 && (
        <div className="rounded-lg px-4 py-2.5 mb-4 text-sm font-medium flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Esta factura vence en <strong className="mx-1">{daysLeft} día{daysLeft !== 1 ? "s" : ""}</strong> ({fmtDate(invoice.dueDate)}). Recordar al cliente.
        </div>
      )}
      {invoice.status === "pagada" && invoice.paidAt && (
        <div className="rounded-lg px-4 py-2.5 mb-4 text-sm font-medium flex items-center gap-2 bg-green-50 text-green-800 border border-green-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Pago recibido el {fmtDate(invoice.paidAt)}.
        </div>
      )}

      {/* Workflow de cobro */}
      {invoice.status !== "pagada" && invoice.status !== "anulada" && (
        <Card className="p-3 mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium mr-1">Acciones:</span>
          {invoice.status === "borrador" && (
            <Button size="sm" onClick={() => transition("emitida", "Factura emitida")} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <FileText className="h-4 w-4 mr-1" />}
              Emitir factura
            </Button>
          )}
          {invoice.status === "emitida" && (
            <Button size="sm" onClick={() => transition("enviada", "Factura enviada al cliente")} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}
              Marcar como enviada
            </Button>
          )}
          {(invoice.status === "emitida" || invoice.status === "enviada" || invoice.status === "vencida") && (
            <Button size="sm" variant="default" className="bg-green-600 hover:bg-green-700" onClick={() => transition("pagada", "Pago registrado")} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Receipt className="h-4 w-4 mr-1" />}
              Registrar pago
            </Button>
          )}
          <Button size="sm" variant="outline" className="ml-auto text-destructive hover:text-destructive" onClick={() => transition("anulada", "Factura anulada")} disabled={busy}>
            <Ban className="h-4 w-4 mr-1" />Anular
          </Button>
        </Card>
      )}

      <Tabs defaultValue="detalle">
        <TabsList className="mb-4">
          <TabsTrigger value="detalle"><FileText className="h-3.5 w-3.5 mr-1.5" />Detalle</TabsTrigger>
          <TabsTrigger value="cliente"><User className="h-3.5 w-3.5 mr-1.5" />Cliente</TabsTrigger>
          <TabsTrigger value="orden"><Truck className="h-3.5 w-3.5 mr-1.5" />Orden</TabsTrigger>
        </TabsList>

        {/* ── Tab Detalle ── */}
        <TabsContent value="detalle">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Datos de la factura */}
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Datos de emisión</h3>
              <Row label="Código" value={invoice.code} />
              <Row label="Fecha emisión" value={fmtDate(invoice.issuedAt)} />
              <Row label="Plazo de pago" value={`${invoice.paymentTermDays} días`} />
              <Row label="Fecha vencimiento" value={fmtDate(invoice.dueDate)} />
              {invoice.paidAt && <Row label="Fecha de pago" value={fmtDate(invoice.paidAt)} />}
              <Separator />
              {invoice.status === "vencida" && (
                <Row label="Mora" value={`${overdueBy} días`} highlight="red" />
              )}
              {(invoice.status === "emitida" || invoice.status === "enviada") && (
                <Row label="Días restantes" value={daysLeft >= 0 ? `${daysLeft} días` : "Vence hoy"} highlight={daysLeft <= 7 ? "amber" : undefined} />
              )}
              {invoice.notes && (
                <>
                  <Separator />
                  <p className="text-xs text-muted-foreground italic">{invoice.notes}</p>
                </>
              )}
            </Card>

            {/* Líneas + totales */}
            <Card className="p-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Líneas de detalle</h3>
              <table className="w-full text-sm mb-4">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-1.5 text-xs font-semibold text-muted-foreground">Descripción</th>
                    <th className="text-right py-1.5 text-xs font-semibold text-muted-foreground">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {invoice.items.map((item, i) => (
                    <tr key={i}>
                      <td className="py-2 text-sm">{item.description}</td>
                      <td className="py-2 text-right tabular-nums">{fmtClp(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Separator />
              <div className="space-y-1.5 mt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Neto</span>
                  <span className="tabular-nums">{fmtClp(invoice.net)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">IVA (19%)</span>
                  <span className="tabular-nums">{fmtClp(invoice.iva)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="tabular-nums">{fmtClp(invoice.total)}</span>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* ── Tab Cliente ── */}
        <TabsContent value="cliente">
          {!customer ? (
            <p className="text-sm text-muted-foreground">Cargando datos del cliente…</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Información del cliente</h3>
                  <Link to={`/customers/${customer.id}`} className="text-xs text-primary hover:underline">Ver ficha →</Link>
                </div>
                <Row label="Nombre" value={customer.name} />
                <Row label="RUT" value={customer.rut} />
                <Row label="Ciudad" value={customer.city} />
                <Row label="Rubro" value={customer.industry} />
                <Row label="Segmento" value={customer.segment} />
                <Separator />
                <Row label="Contacto" value={customer.contact} />
                <Row label="Email" value={customer.email} />
                <Row label="Teléfono" value={customer.phone} />
              </Card>
              <Card className="p-4 space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Condiciones de crédito</h3>
                <Row label="Plazo de pago" value={`${customer.paymentDays} días`} />
                <Row label="Límite de crédito" value={fmtClp(customer.creditLimit)} highlight="blue" />
                <Row label="Cliente desde" value={fmtDate(customer.since)} />
                <Separator />
                <p className="text-xs text-muted-foreground">
                  Esta factura aplica las condiciones vigentes del cliente al momento de emisión. Para modificar condiciones, actualizar el contrato asociado.
                </p>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* ── Tab Orden ── */}
        <TabsContent value="orden">
          {!order ? (
            <p className="text-sm text-muted-foreground">Cargando datos de la orden…</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Orden de transporte</h3>
                  <Link to={`/orders/${order.id}`} className="text-xs text-primary hover:underline">Ver orden →</Link>
                </div>
                <Row label="Código" value={order.code} />
                <Row label="Ruta" value={`${order.origin} → ${order.destination}`} />
                <Row label="Creada" value={fmtDate(order.createdAt)} />
                <Row label="Estado" value={order.status} />
                {order.assignedDriverName && <Row label="Conductor" value={order.assignedDriverName} />}
                {order.assignedVehiclePlate && <Row label="Vehículo" value={order.assignedVehiclePlate} />}
              </Card>
              <Card className="p-4 space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Carga transportada</h3>
                <Row label="Descripción" value={order.cargo.description} />
                <Row label="Peso" value={`${order.cargo.weightKg.toLocaleString("es-CL")} kg`} />
                <Row label="Volumen" value={`${order.cargo.volumeM3} m³`} />
                <Row label="Unidades" value={String(order.cargo.units)} />
                <Separator />
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Costos de la orden</h3>
                <CostRow label="Flete"         value={fmtClp(order.cost.freight)} />
                <CostRow label="Peajes"        value={fmtClp(order.cost.tolls)} />
                <CostRow label="Combustible"   value={fmtClp(order.cost.fuel)} />
                <CostRow label="Otros"         value={fmtClp(order.cost.other)} />
                <Separator />
                <div className="flex justify-between font-semibold text-sm">
                  <span>Total orden</span>
                  <span className="tabular-nums">{fmtClp(order.cost.total)}</span>
                </div>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function Row({ label, value, highlight }: {
  label: string; value: string;
  highlight?: "red" | "amber" | "blue";
}) {
  return (
    <div className="flex justify-between items-center text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={cn(
        "font-medium text-right",
        highlight === "red"   && "text-red-600 font-semibold",
        highlight === "amber" && "text-amber-600 font-semibold",
        highlight === "blue"  && "text-blue-700 font-semibold",
      )}>{value}</span>
    </div>
  );
}

function CostRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
