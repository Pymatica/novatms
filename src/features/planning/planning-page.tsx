import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Search, Package, Truck, Users, CheckCircle, Loader2, AlertTriangle, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { usePlannableOrders, useVehicles, useDrivers, useCreateTripFromPlanning } from "@/lib/api/hooks";
import type { Trip } from "@/mocks/types";
import { cn } from "@/lib/utils";

export function PlanningPage() {
  const { data: plannableOrders = [], isLoading } = usePlannableOrders();
  const { data: vehicles = [] } = useVehicles();
  const { data: drivers = [] } = useDrivers();
  const createTrips = useCreateTripFromPlanning();

  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [sessionTrips, setSessionTrips] = useState<Trip[]>([]);

  const filtered = useMemo(() => {
    if (!q) return plannableOrders;
    const lq = q.toLowerCase();
    return plannableOrders.filter((o) =>
      o.code.toLowerCase().includes(lq) ||
      o.customerName.toLowerCase().includes(lq) ||
      o.origin.toLowerCase().includes(lq) ||
      o.destination.toLowerCase().includes(lq),
    );
  }, [plannableOrders, q]);

  const availableVehicles = useMemo(() => vehicles.filter((v) => v.status === "disponible"), [vehicles]);
  const availableDrivers = useMemo(() => drivers.filter((d) => d.status === "disponible"), [drivers]);

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((o) => o.id)));
  };

  const selectedOrders = plannableOrders.filter((o) => selected.has(o.id));
  const totalWeightKg = selectedOrders.reduce((s, o) => s + o.cargo.weightKg, 0);

  const selectedVehicle = availableVehicles.find((v) => v.id === vehicleId);
  const selectedDriver = availableDrivers.find((d) => d.id === driverId);

  const capacityPct = selectedVehicle ? Math.min(100, (totalWeightKg / selectedVehicle.capacityKg) * 100) : 0;
  const isOverloaded = !!selectedVehicle && totalWeightKg > selectedVehicle.capacityKg;

  const canDispatch = selected.size > 0 && vehicleId && driverId && !isOverloaded;

  // Map: markers for all selected order stops
  const markers: MapMarker[] = useMemo(() => {
    const seen = new Set<string>();
    return selectedOrders.flatMap((o) =>
      o.stops.map((s) => {
        const key = `${s.lat},${s.lng}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return {
          id: `${o.id}-${s.id}`,
          lat: s.lat, lng: s.lng,
          label: `${o.code} · ${s.type}`,
          sublabel: `${s.city}`,
          type: s.type === "origen" ? "origin" as const : "destination" as const,
        };
      }).filter(Boolean) as MapMarker[],
    );
  }, [selectedOrders]);

  const polylines: MapPolyline[] = useMemo(() =>
    selectedOrders.map((o) => ({
      id: o.id,
      path: o.stops.map((s) => [s.lat, s.lng] as [number, number]),
      color: "#3b82f6",
    })), [selectedOrders]);

  const mapCenter: [number, number] = markers.length > 0
    ? [markers.reduce((s, m) => s + m.lat, 0) / markers.length, markers.reduce((s, m) => s + m.lng, 0) / markers.length]
    : [-33.45, -70.66];

  const handleDispatch = async () => {
    try {
      const trips = await createTrips.mutateAsync({
        orderIds: [...selected],
        vehicleId,
        driverId,
      });
      setSessionTrips((prev) => [...trips, ...prev]);
      setSelected(new Set());
      setVehicleId(""); setDriverId("");
      toast.success(`${trips.length} viaje${trips.length > 1 ? "s" : ""} creado${trips.length > 1 ? "s" : ""} exitosamente`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al crear viajes");
    }
  };

  return (
    <div>
      <PageHeader
        title="Planificación de Despacho"
        subtitle="Asigna órdenes planificadas a vehículos y conductores disponibles"
        action={
          <Link to="/trips">
            <Button variant="outline" size="sm">Ver todos los viajes <ArrowRight className="h-4 w-4 ml-1" /></Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Columna 1: Órdenes pendientes ── */}
        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                <Package className="h-4 w-4" />
                Órdenes pendientes
                <span className="ml-1 rounded-full bg-primary/10 text-primary text-xs px-1.5">{plannableOrders.length}</span>
              </h3>
              {filtered.length > 0 && (
                <button onClick={toggleAll} className="text-xs text-primary hover:underline">
                  {selected.size === filtered.length ? "Deseleccionar todo" : "Seleccionar todo"}
                </button>
              )}
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Buscar…" className="pl-8 h-8 text-xs" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>

            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
              {isLoading && <p className="text-sm text-muted-foreground text-center py-4">Cargando…</p>}
              {!isLoading && filtered.length === 0 && (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  {plannableOrders.length === 0 ? "Todas las órdenes están asignadas" : "Sin resultados"}
                </div>
              )}
              {filtered.map((o) => {
                const isSelected = selected.has(o.id);
                return (
                  <label key={o.id} className={cn(
                    "flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors",
                    isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  )}>
                    <Checkbox checked={isSelected} onCheckedChange={() => toggle(o.id)} className="mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-primary">{o.code}</span>
                        <span className="text-xs text-muted-foreground">{o.cargo.weightKg.toLocaleString("es-CL")} kg</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{o.customerName}</p>
                      <p className="text-xs mt-0.5 flex items-center gap-1">
                        <span className="text-muted-foreground">{o.origin}</span>
                        <ArrowRight className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
                        <span className="font-medium truncate">{o.destination}</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{new Date(o.createdAt).toLocaleDateString("es-CL")}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            {selected.size > 0 && (
              <div className="mt-3 pt-3 border-t text-xs text-muted-foreground flex justify-between">
                <span><strong className="text-foreground">{selected.size}</strong> orden{selected.size > 1 ? "es" : ""} seleccionada{selected.size > 1 ? "s" : ""}</span>
                <span><strong className="text-foreground">{totalWeightKg.toLocaleString("es-CL")}</strong> kg total</span>
              </div>
            )}
          </Card>
        </div>

        {/* ── Columna 2: Asignación ── */}
        <div className="space-y-3">
          {/* Vehículos */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <Truck className="h-4 w-4" />Vehículos disponibles
              <span className="ml-1 rounded-full bg-primary/10 text-primary text-xs px-1.5">{availableVehicles.length}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
              {availableVehicles.map((v) => (
                <button key={v.id} onClick={() => setVehicleId(v.id === vehicleId ? "" : v.id)}
                  className={cn(
                    "text-left p-2.5 rounded-lg border text-xs transition-colors",
                    v.id === vehicleId ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                  )}>
                  <p className="font-semibold">{v.plate}</p>
                  <p className="text-muted-foreground">{v.brand} {v.model}</p>
                  <p className="text-muted-foreground">{v.capacityKg.toLocaleString("es-CL")} kg</p>
                </button>
              ))}
              {availableVehicles.length === 0 && <p className="col-span-2 text-xs text-muted-foreground text-center py-2">Sin vehículos disponibles</p>}
            </div>
          </Card>

          {/* Conductores */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <Users className="h-4 w-4" />Conductores disponibles
              <span className="ml-1 rounded-full bg-primary/10 text-primary text-xs px-1.5">{availableDrivers.length}</span>
            </h3>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {availableDrivers.map((d) => (
                <button key={d.id} onClick={() => setDriverId(d.id === driverId ? "" : d.id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex justify-between items-center",
                    d.id === driverId ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                  )}>
                  <span className="font-medium">{d.name}</span>
                  <span className="text-muted-foreground">Lic. {d.license}</span>
                </button>
              ))}
              {availableDrivers.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">Sin conductores disponibles</p>}
            </div>
          </Card>

          {/* Validación de capacidad */}
          {selectedVehicle && selected.size > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-3">Validación de carga</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Carga seleccionada</span>
                  <span className={cn("font-semibold", isOverloaded ? "text-destructive" : "text-foreground")}>
                    {totalWeightKg.toLocaleString("es-CL")} kg
                  </span>
                </div>
                <div className="h-3 rounded-full bg-muted overflow-hidden">
                  <div className={cn(
                    "h-full rounded-full transition-all",
                    isOverloaded ? "bg-destructive" : capacityPct > 80 ? "bg-amber-500" : "bg-green-500",
                  )} style={{ width: `${Math.min(capacityPct, 100)}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                  <span className={cn(isOverloaded ? "text-destructive font-medium" : "text-muted-foreground")}>
                    {capacityPct.toFixed(0)}% de capacidad
                  </span>
                  <span className="text-muted-foreground">Máx. {selectedVehicle.capacityKg.toLocaleString("es-CL")} kg</span>
                </div>
                {isOverloaded && (
                  <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3.5 w-3.5" />Excede la capacidad del vehículo
                  </p>
                )}
                {!isOverloaded && capacityPct > 80 && (
                  <p className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />Carga alta — verificar estiba
                  </p>
                )}
              </div>
            </Card>
          )}

          {/* Resumen + acción */}
          <Card className="p-4">
            {(selectedVehicle || selectedDriver) && (
              <div className="mb-3 text-xs space-y-1">
                {selectedVehicle && <p><span className="text-muted-foreground">Vehículo: </span><span className="font-medium">{selectedVehicle.plate} · {selectedVehicle.brand} {selectedVehicle.model}</span></p>}
                {selectedDriver && <p><span className="text-muted-foreground">Conductor: </span><span className="font-medium">{selectedDriver.name}</span></p>}
                {selected.size > 0 && <p><span className="text-muted-foreground">Órdenes: </span><span className="font-medium">{selected.size} ({totalWeightKg.toLocaleString("es-CL")} kg)</span></p>}
                <Separator className="mt-2" />
              </div>
            )}
            <Button
              className="w-full"
              disabled={!canDispatch || createTrips.isPending}
              onClick={handleDispatch}
            >
              {createTrips.isPending
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creando viajes…</>
                : <><CheckCircle className="h-4 w-4 mr-2" />Crear viaje{selected.size > 1 ? `s (${selected.size})` : ""}</>
              }
            </Button>
            {!vehicleId && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona un vehículo</p>}
            {vehicleId && !driverId && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona un conductor</p>}
            {vehicleId && driverId && selected.size === 0 && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona al menos una orden</p>}
          </Card>
        </div>

        {/* ── Columna 3: Mapa + sesión ── */}
        <div className="space-y-3">
          <Card className="overflow-hidden h-80">
            <MapView markers={markers} polylines={polylines} center={mapCenter} zoom={selected.size > 0 ? 8 : 6} />
          </Card>

          {sessionTrips.length > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Viajes creados esta sesión
                <span className="ml-1 rounded-full bg-green-100 text-green-700 text-xs px-1.5">{sessionTrips.length}</span>
              </h3>
              <div className="space-y-2">
                {sessionTrips.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs border rounded-lg px-3 py-2">
                    <div>
                      <p className="font-semibold">{t.code}</p>
                      <p className="text-muted-foreground">{t.vehiclePlate} · {t.driverName}</p>
                    </div>
                    <Link to={`/trips/${t.id}`} className="text-primary hover:underline font-medium">Ver →</Link>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {selected.size === 0 && sessionTrips.length === 0 && (
            <Card className="p-4 text-center text-muted-foreground">
              <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Selecciona órdenes para ver la ruta en el mapa</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
