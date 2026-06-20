import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle, XCircle, Truck, Play, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOrder, useUpdateOrderStatus, useAssignOrder, useVehicles, useDrivers } from "@/lib/api/hooks";
import type { OrderStatus } from "@/mocks/types";

const TIMELINE: OrderStatus[] = ["pendiente", "asignada", "en_curso", "entregada"];

const TIMELINE_LABELS: Record<string, string> = {
  pendiente: "Pendiente", asignada: "Asignada",
  en_curso: "En curso", entregada: "Entregada",
};

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: order, isLoading } = useOrder(id);
  const { data: vehicles = [] } = useVehicles();
  const { data: drivers = [] } = useDrivers();
  const updateStatus = useUpdateOrderStatus();
  const assignOrder = useAssignOrder();

  const [cancelDialog, setCancelDialog] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!order) return <p className="text-muted-foreground p-4">Orden no encontrada.</p>;

  const currentStep = TIMELINE.indexOf(order.status as OrderStatus);
  const isCancelled = order.status === "cancelada";
  const isFinal = order.status === "entregada" || isCancelled;

  const availableVehicles = vehicles.filter((v) => v.status === "disponible");
  const availableDrivers = drivers.filter((d) => d.status === "disponible");

  const canAssign = order.status === "pendiente" && !order.assignedVehicleId;
  const canConfirmAssign = canAssign && vehicleId && driverId;

  const transition = async (newStatus: OrderStatus, successMsg: string) => {
    try {
      await updateStatus.mutateAsync({ id: order.id, status: newStatus });
      toast.success(successMsg);
      if (newStatus === "cancelada") setCancelDialog(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al actualizar la orden");
    }
  };

  const handleAssign = async () => {
    try {
      await assignOrder.mutateAsync({ id: order.id, vehicleId, driverId });
      toast.success("Vehículo y conductor asignados");
      setVehicleId(""); setDriverId("");
    } catch {
      toast.error("Error al asignar");
    }
  };

  const isBusy = updateStatus.isPending || assignOrder.isPending;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/orders")} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver
      </Button>
      <PageHeader
        title={order.code}
        subtitle={`Cliente: ${order.customerName}`}
        action={<StatusBadge status={order.status} />}
      />

      {/* Timeline de progreso */}
      {!isCancelled && (
        <Card className="p-4 mb-4">
          <div className="flex items-center">
            {TIMELINE.map((step, i) => (
              <div key={step} className="flex items-center flex-1 last:flex-none">
                <div className={`h-8 w-8 rounded-full grid place-items-center text-xs font-bold shrink-0 ${
                  i < currentStep ? "bg-primary text-primary-foreground" :
                  i === currentStep ? "bg-primary text-primary-foreground ring-4 ring-primary/20" :
                  "bg-muted text-muted-foreground"
                }`}>{i < currentStep ? <CheckCircle className="h-4 w-4" /> : i + 1}</div>
                <span className="ml-2 text-xs capitalize hidden md:inline text-muted-foreground">{TIMELINE_LABELS[step]}</span>
                {i < TIMELINE.length - 1 && <Separator className={`flex-1 mx-3 ${i < currentStep ? "bg-primary" : ""}`} />}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Acciones de transición */}
      {!isFinal && (
        <Card className="p-4 mb-4">
          <h3 className="font-semibold text-sm mb-3">Acciones</h3>
          <div className="flex flex-wrap gap-2">
            {order.status === "pendiente" && (
              <Button onClick={() => transition("asignada", "Orden asignada")} disabled={isBusy || !order.assignedVehicleId}>
                {isBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                Confirmar asignación
              </Button>
            )}
            {order.status === "asignada" && (
              <Button onClick={() => transition("en_curso", "Despacho iniciado")} disabled={isBusy}>
                {isBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
                Iniciar despacho
              </Button>
            )}
            {order.status === "en_curso" && (
              <Button onClick={() => transition("entregada", "¡Entrega confirmada!")} disabled={isBusy}>
                {isBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                Confirmar entrega
              </Button>
            )}
            <Button variant="destructive" onClick={() => setCancelDialog(true)} disabled={isBusy}>
              <XCircle className="h-4 w-4 mr-1" />Cancelar orden
            </Button>
          </div>
        </Card>
      )}

      {/* Panel de asignación */}
      {(canAssign || order.assignedVehicleId) && (
        <Card className="p-4 mb-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Truck className="h-4 w-4" />Asignación de recursos</h3>
          {order.assignedVehicleId ? (
            <div className="flex gap-6 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Vehículo</p>
                <p className="font-medium">{order.assignedVehiclePlate}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Conductor</p>
                <p className="font-medium">{order.assignedDriverName}</p>
              </div>
              {order.tripIds.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground">Viaje{order.tripIds.length > 1 ? "s" : ""}</p>
                  <div className="flex flex-col gap-0.5">
                    {order.tripIds.map((tid) => (
                      <Link key={tid} to={`/trips/${tid}`} className="font-medium text-primary hover:underline text-sm">{tid}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 items-end">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Vehículo disponible</p>
                <Select value={vehicleId} onValueChange={setVehicleId}>
                  <SelectTrigger className="w-52"><SelectValue placeholder="Seleccionar vehículo" /></SelectTrigger>
                  <SelectContent>{availableVehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.plate} · {v.brand} {v.model}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Conductor disponible</p>
                <Select value={driverId} onValueChange={setDriverId}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="Seleccionar conductor" /></SelectTrigger>
                  <SelectContent>{availableDrivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button onClick={handleAssign} disabled={!canConfirmAssign || isBusy}>
                {isBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Truck className="h-4 w-4 mr-1" />}
                Asignar
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Detalle de paradas, carga, documentos y costos */}
      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <Card className="p-4 space-y-2 lg:col-span-2">
          <h3 className="font-semibold text-sm">Paradas</h3>
          {order.stops.map((s) => (
            <div key={s.id} className="flex gap-3 text-sm border-l-2 border-primary pl-3 py-1">
              <span className="font-medium capitalize w-20">{s.type}</span>
              <span className="text-muted-foreground">{s.address}, {s.city}</span>
              {s.plannedAt && <span className="ml-auto text-xs text-muted-foreground">{new Date(s.plannedAt).toLocaleDateString("es-CL")}</span>}
            </div>
          ))}
          <Separator />
          <h3 className="font-semibold text-sm pt-2">Carga</h3>
          <p className="text-sm text-muted-foreground">
            {order.cargo.description} — {order.cargo.weightKg.toLocaleString("es-CL")} kg · {order.cargo.volumeM3} m³ · {order.cargo.units} bultos
          </p>
          <Separator />
          <h3 className="font-semibold text-sm pt-2">Documentos</h3>
          {order.documents.length > 0
            ? order.documents.map((d) => <p key={d.id} className="text-sm text-muted-foreground">📄 {d.name} ({d.type})</p>)
            : <p className="text-sm text-muted-foreground">Sin documentos adjuntos.</p>
          }
        </Card>

        <div className="space-y-4">
          <Card className="p-4 space-y-2">
            <h3 className="font-semibold text-sm">Costos</h3>
            <CostRow label="Flete" value={order.cost.freight} />
            <CostRow label="Peajes" value={order.cost.tolls} />
            <CostRow label="Combustible" value={order.cost.fuel} />
            <CostRow label="Otros" value={order.cost.other} />
            <Separator />
            <CostRow label="Total" value={order.cost.total} bold />
          </Card>

          {/* Historial de actividad */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3">Historial de actividad</h3>
            <ol className="space-y-2">
              {[...order.activityLog].reverse().map((entry) => (
                <li key={entry.id} className="flex gap-2 text-xs">
                  <div className="flex flex-col items-center">
                    <div className="h-2 w-2 rounded-full bg-primary mt-1 shrink-0" />
                    <div className="w-px flex-1 bg-border" />
                  </div>
                  <div className="pb-2">
                    <p className="font-medium text-foreground">{entry.action}</p>
                    <p className="text-muted-foreground">{entry.user} · {new Date(entry.timestamp).toLocaleString("es-CL")}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* Dialog de cancelación */}
      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Cancelar orden {order.code}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Esta acción no se puede deshacer. La orden quedará en estado <strong>cancelada</strong>.</p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setCancelDialog(false)} disabled={isBusy}>Volver</Button>
            <Button variant="destructive" onClick={() => transition("cancelada", "Orden cancelada")} disabled={isBusy}>
              {isBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Confirmar cancelación
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CostRow({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? "font-bold" : "text-muted-foreground"}`}>
      <span>{label}</span><span>${value.toLocaleString("es-CL")}</span>
    </div>
  );
}
