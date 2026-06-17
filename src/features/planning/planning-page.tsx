import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrders, useVehicles, useDrivers } from "@/lib/api/hooks";

interface PlannedTrip { id: string; vehiclePlate: string; driverName: string; orderCodes: string[]; }

export function PlanningPage() {
  const { data: orders = [] } = useOrders();
  const { data: vehicles = [] } = useVehicles();
  const { data: drivers = [] } = useDrivers();

  const pending = useMemo(() => orders.filter((o) => o.status === "planificada"), [orders]);
  const availableVehicles = useMemo(() => vehicles.filter((v) => v.status === "disponible"), [vehicles]);
  const availableDrivers = useMemo(() => drivers.filter((d) => d.status === "disponible"), [drivers]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [planned, setPlanned] = useState<PlannedTrip[]>([]);

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const selectedOrders = pending.filter((o) => selected.has(o.id));
  const stops = selectedOrders.flatMap((o) => o.stops);
  const markers = stops.map((s) => ({ id: s.id + s.address, lat: s.lat, lng: s.lng, label: s.city, sublabel: s.type }));
  const polyline = stops.length > 1 ? [{ id: "plan", path: stops.map((s) => [s.lat, s.lng] as [number, number]), color: "#3b82f6" }] : [];

  const canPlan = selected.size > 0 && vehicleId && driverId;
  const createTrip = () => {
    const v = availableVehicles.find((x) => x.id === vehicleId);
    const d = availableDrivers.find((x) => x.id === driverId);
    if (!v || !d) return;
    setPlanned((prev) => [{
      id: `plan-${Date.now()}`, vehiclePlate: v.plate, driverName: d.name,
      orderCodes: selectedOrders.map((o) => o.code),
    }, ...prev]);
    setSelected(new Set());
    setVehicleId(""); setDriverId("");
  };

  return (
    <div>
      <PageHeader title="Planificación de Rutas" subtitle="Asigna órdenes pendientes a vehículos y conductores" />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-1 max-h-[70vh] overflow-y-auto">
          <h3 className="font-semibold text-sm mb-3">Órdenes pendientes ({pending.length})</h3>
          <div className="space-y-2">
            {pending.map((o) => (
              <label key={o.id} className="flex items-start gap-2 text-sm p-2 rounded hover:bg-accent/50 cursor-pointer">
                <Checkbox checked={selected.has(o.id)} onCheckedChange={() => toggle(o.id)} className="mt-0.5" />
                <span>
                  <span className="font-medium">{o.code}</span>
                  <span className="block text-xs text-muted-foreground">{o.customerName} · {o.origin} → {o.destination}</span>
                </span>
              </label>
            ))}
            {pending.length === 0 && <p className="text-sm text-muted-foreground">No hay órdenes pendientes.</p>}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">Asignación ({selected.size} órdenes seleccionadas)</h3>
            <div className="flex flex-wrap gap-3">
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger className="w-56"><SelectValue placeholder="Vehículo disponible" /></SelectTrigger>
                <SelectContent>{availableVehicles.map((v) => <SelectItem key={v.id} value={v.id}>{v.plate} · {v.brand} {v.model}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={driverId} onValueChange={setDriverId}>
                <SelectTrigger className="w-56"><SelectValue placeholder="Conductor disponible" /></SelectTrigger>
                <SelectContent>{availableDrivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
              </Select>
              <Button onClick={createTrip} disabled={!canPlan}>Crear viaje planificado</Button>
            </div>
          </Card>

          <Card className="overflow-hidden h-80">
            <MapView markers={markers} polylines={polyline} center={[-33.45, -70.66]} zoom={10} />
          </Card>

          {planned.length > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-2">Viajes planificados (sesión)</h3>
              <div className="space-y-2">
                {planned.map((p) => (
                  <div key={p.id} className="text-sm flex justify-between border-b pb-2">
                    <span><span className="font-medium">{p.vehiclePlate}</span> · {p.driverName}</span>
                    <span className="text-muted-foreground">{p.orderCodes.join(", ")}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
