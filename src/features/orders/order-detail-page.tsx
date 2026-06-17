import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useOrder } from "@/lib/api/hooks";

const TIMELINE = ["borrador", "planificada", "en_transito", "entregada"];

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: order, isLoading } = useOrder(id);

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!order) return <p className="text-muted-foreground">Orden no encontrada.</p>;

  const currentStep = TIMELINE.indexOf(order.status);

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/orders")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={order.code} subtitle={`Cliente: ${order.customerName}`} action={<StatusBadge status={order.status} />} />

      {order.status !== "cancelada" && (
        <Card className="p-4 mb-4">
          <div className="flex items-center justify-between">
            {TIMELINE.map((step, i) => (
              <div key={step} className="flex-1 flex items-center">
                <div className={`h-8 w-8 rounded-full grid place-items-center text-xs font-bold ${i <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                <span className="ml-2 text-xs capitalize hidden md:inline">{step.replace("_", " ")}</span>
                {i < TIMELINE.length - 1 && <Separator className={`flex-1 mx-2 ${i < currentStep ? "bg-primary" : ""}`} />}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2 lg:col-span-2">
          <h3 className="font-semibold text-sm">Paradas</h3>
          {order.stops.map((s) => (
            <div key={s.id} className="flex gap-3 text-sm border-l-2 border-primary pl-3 py-1">
              <span className="font-medium capitalize">{s.type}</span>
              <span className="text-muted-foreground">{s.address}, {s.city}</span>
            </div>
          ))}
          <Separator />
          <h3 className="font-semibold text-sm pt-2">Carga</h3>
          <p className="text-sm text-muted-foreground">{order.cargo.description} — {order.cargo.weightKg.toLocaleString("es-CL")} kg · {order.cargo.volumeM3} m³ · {order.cargo.units} bultos</p>
          <Separator />
          <h3 className="font-semibold text-sm pt-2">Documentos</h3>
          {order.documents.map((d) => <p key={d.id} className="text-sm text-muted-foreground">📄 {d.name} ({d.type})</p>)}
        </Card>
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Costos</h3>
          <Row label="Flete" value={order.cost.freight} />
          <Row label="Peajes" value={order.cost.tolls} />
          <Row label="Combustible" value={order.cost.fuel} />
          <Row label="Otros" value={order.cost.other} />
          <Separator />
          <Row label="Total" value={order.cost.total} bold />
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? "font-bold" : "text-muted-foreground"}`}>
      <span>{label}</span><span>${value.toLocaleString("es-CL")}</span>
    </div>
  );
}
