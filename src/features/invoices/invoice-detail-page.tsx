import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useInvoice, useOrder } from "@/lib/api/hooks";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

export function InvoiceDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: invoice, isLoading } = useInvoice(id);
  const { data: order } = useOrder(invoice?.orderId ?? "");

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!invoice) return <p className="text-muted-foreground">Factura no encontrada.</p>;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/invoices")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={invoice.code} subtitle={`Cliente: ${invoice.customerName}`} action={<StatusBadge status={invoice.status} />} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Datos de la factura</h3>
          <Row label="Emisión" value={fmtDate(invoice.issuedAt)} />
          <Row label="Vencimiento" value={fmtDate(invoice.dueDate)} />
          <Separator />
          <button onClick={() => navigate(`/orders/${invoice.orderId}`)}
            className="flex items-center gap-2 text-sm text-primary hover:underline pt-1">
            <FileText className="h-4 w-4" />Orden {invoice.orderCode}
          </button>
        </Card>
        <Card className="p-4 space-y-2 lg:col-span-2">
          <h3 className="font-semibold text-sm">Detalle</h3>
          {order && (
            <>
              <Row label="Flete" value={fmt(order.cost.freight)} muted />
              <Row label="Peajes" value={fmt(order.cost.tolls)} muted />
              <Row label="Combustible" value={fmt(order.cost.fuel)} muted />
              <Row label="Otros" value={fmt(order.cost.other)} muted />
              <Separator />
            </>
          )}
          <Row label="Neto" value={fmt(invoice.net)} />
          <Row label="IVA (19%)" value={fmt(invoice.iva)} />
          <Separator />
          <Row label="Total" value={fmt(invoice.total)} bold />
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? "font-bold text-base" : muted ? "text-muted-foreground" : ""}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
