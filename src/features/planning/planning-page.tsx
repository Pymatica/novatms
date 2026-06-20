import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Search, Package, Truck, Users, CheckCircle, Loader2, AlertTriangle,
  ArrowRight, Zap, BarChart3, Layers, ChevronDown, SlidersHorizontal, X, MapPin, Calendar,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { usePlannableOrders, useVehicles, useDrivers, useCreateTripFromPlanning, useTrips, useOrders } from "@/lib/api/hooks";
import type { Trip } from "@/mocks/types";
import {
  vehicleFitForOrders, consolidationCandidates, avgFillRate, fillRate,
  tripFillRates, FIT_META, SAVINGS_META,
  type FitAssessment,
} from "./planning-metrics";
import { cn } from "@/lib/utils";

type RightTab = "mapa" | "consolidacion" | "fillrate";

export function PlanningPage() {
  const { data: plannableOrders = [], isLoading } = usePlannableOrders();
  const { data: vehicles = [] } = useVehicles();
  const { data: drivers = [] } = useDrivers();
  const { data: allTrips = [] } = useTrips();
  const { data: allOrders = [] } = useOrders();
  const createTrips = useCreateTripFromPlanning();

  const [q, setQ] = useState("");
  const [originFilter, setOriginFilter] = useState("all");
  const [destFilter, setDestFilter] = useState("all");
  const [onlyConsolidable, setOnlyConsolidable] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [consolidate, setConsolidate] = useState(true);
  const [sessionTrips, setSessionTrips] = useState<Trip[]>([]);
  const [rightTab, setRightTab] = useState<RightTab>("mapa");

  // ── Sugerencias de consolidación (también alimenta el filtro "consolidables") ──
  const consolidation = useMemo(() => consolidationCandidates(plannableOrders), [plannableOrders]);
  const consolidableIds = useMemo(
    () => new Set(consolidation.flatMap((g) => g.orders.map((o) => o.id))),
    [consolidation],
  );

  const originCities = useMemo(() => [...new Set(plannableOrders.map((o) => o.originCity))].sort(), [plannableOrders]);
  const destCities   = useMemo(() => [...new Set(plannableOrders.map((o) => o.destinationCity))].sort(), [plannableOrders]);

  const filtered = useMemo(() => {
    const lq = q.toLowerCase();
    return plannableOrders.filter((o) =>
      (originFilter === "all" || o.originCity === originFilter) &&
      (destFilter === "all" || o.destinationCity === destFilter) &&
      (!onlyConsolidable || consolidableIds.has(o.id)) &&
      (!lq ||
        o.code.toLowerCase().includes(lq) ||
        o.customerName.toLowerCase().includes(lq) ||
        o.origin.toLowerCase().includes(lq) ||
        o.destination.toLowerCase().includes(lq)),
    );
  }, [plannableOrders, q, originFilter, destFilter, onlyConsolidable, consolidableIds]);

  const activeFilters = (originFilter !== "all" ? 1 : 0) + (destFilter !== "all" ? 1 : 0) + (onlyConsolidable ? 1 : 0);
  const clearFilters = () => { setOriginFilter("all"); setDestFilter("all"); setOnlyConsolidable(false); };
  const toggleExpand = (id: string) => setExpanded((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const availableVehicles = useMemo(() => vehicles.filter((v) => v.status === "disponible"), [vehicles]);
  const availableDrivers  = useMemo(() => drivers.filter((d)  => d.status === "disponible"),  [drivers]);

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
  const totalWeightKg   = selectedOrders.reduce((s, o) => s + o.cargo.weightKg, 0);
  const totalVolumeM3   = selectedOrders.reduce((s, o) => s + o.cargo.volumeM3, 0);

  const selectedVehicle = availableVehicles.find((v) => v.id === vehicleId);
  const selectedDriver  = availableDrivers.find((d)  => d.id === driverId);

  // ── Fit assessment para el vehículo seleccionado ──
  const fit: FitAssessment = useMemo(
    () => vehicleFitForOrders(selectedVehicle ?? availableVehicles[0] ?? vehicles[0] ?? {} as never, selectedOrders),
    [selectedVehicle, selectedOrders, availableVehicles, vehicles],
  );
  const fitForSelectedVehicle = !!selectedVehicle;

  // ── Fit mini-score por vehículo para el picker ──
  const vehicleFitMap = useMemo(() => {
    if (selectedOrders.length === 0) return new Map<string, FitAssessment>();
    return new Map(availableVehicles.map((v) => [v.id, vehicleFitForOrders(v, selectedOrders)]));
  }, [availableVehicles, selectedOrders]);

  // ── Fill rate histórico ──
  const orderMap  = useMemo(() => new Map(allOrders.map((o) => [o.id, o])), [allOrders]);
  const vehicleMap = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles]);
  const fillRates = useMemo(() => tripFillRates(allTrips, orderMap, vehicleMap), [allTrips, orderMap, vehicleMap]);
  const avgFR = useMemo(() => avgFillRate(fillRates), [fillRates]);

  const canDispatch = selected.size > 0 && vehicleId && driverId && fit.level !== "no_apto";

  // ── Mapa ──
  const markers: MapMarker[] = useMemo(() => {
    const seen = new Set<string>();
    return selectedOrders.flatMap((o) =>
      o.stops.map((s) => {
        const key = `${s.lat},${s.lng}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return { id: `${o.id}-${s.id}`, lat: s.lat, lng: s.lng, label: `${o.code} · ${s.type}`, sublabel: s.city, type: s.type === "origen" ? "origin" as const : "destination" as const };
      }).filter(Boolean) as MapMarker[],
    );
  }, [selectedOrders]);

  const polylines: MapPolyline[] = useMemo(() =>
    selectedOrders.map((o) => ({
      id: o.id, path: o.stops.map((s) => [s.lat, s.lng] as [number, number]), color: "#3b82f6",
    })), [selectedOrders]);

  const mapCenter: [number, number] = markers.length > 0
    ? [markers.reduce((s, m) => s + m.lat, 0) / markers.length, markers.reduce((s, m) => s + m.lng, 0) / markers.length]
    : [-33.45, -70.66];

  const handleDispatch = async () => {
    try {
      const trips = await createTrips.mutateAsync({ orderIds: [...selected], vehicleId, driverId, consolidate });
      setSessionTrips((prev) => [...trips, ...prev]);
      const n = selected.size;
      setSelected(new Set());
      setVehicleId(""); setDriverId("");
      toast.success(
        consolidate && n > 1
          ? `Viaje consolidado creado con ${n} órdenes`
          : `${trips.length} viaje${trips.length > 1 ? "s" : ""} creado${trips.length > 1 ? "s" : ""} exitosamente`,
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al crear viajes");
    }
  };

  return (
    <div>
      <PageHeader
        title="Planificación de Despacho"
        subtitle="Asignación inteligente de carga — validación de capacidad y consolidación"
        action={
          <Link to="/trips">
            <Button variant="outline" size="sm">Ver todos los viajes <ArrowRight className="h-4 w-4 ml-1" /></Button>
          </Link>
        }
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <KpiCard icon={<Package className="h-4 w-4" />} label="Órdenes pendientes" value={plannableOrders.length} unit="órdenes" />
        <KpiCard icon={<Truck className="h-4 w-4" />} label="Vehículos disponibles" value={availableVehicles.length} unit="vehículos" />
        <KpiCard icon={<BarChart3 className="h-4 w-4" />} label="Fill rate promedio" value={avgFR} unit="%" highlight={avgFR < 60} />
        <KpiCard icon={<Layers className="h-4 w-4" />} label="Grupos consolidables" value={consolidation.length} unit="grupos" highlight={consolidation.length > 0} positive />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Col 1: Órdenes ── */}
        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                <Package className="h-4 w-4" />Órdenes pendientes
                <span className="ml-1 rounded-full bg-primary/10 text-primary text-xs px-1.5">{plannableOrders.length}</span>
              </h3>
              {filtered.length > 0 && (
                <button onClick={toggleAll} className="text-xs text-primary hover:underline">
                  {selected.size === filtered.length ? "Deseleccionar todo" : "Seleccionar todo"}
                </button>
              )}
            </div>

            <div className="flex gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Buscar código, cliente, dirección…" className="pl-8 h-8 text-xs" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <Button type="button" variant={showFilters || activeFilters > 0 ? "default" : "outline"} size="sm" className="h-8 px-2.5 shrink-0"
                onClick={() => setShowFilters((s) => !s)}>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {activeFilters > 0 && <span className="ml-1 text-[10px] font-bold">{activeFilters}</span>}
              </Button>
            </div>

            {showFilters && (
              <div className="mb-3 p-3 rounded-lg border bg-muted/30 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Origen</p>
                    <Select value={originFilter} onValueChange={setOriginFilter}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas</SelectItem>
                        {originCities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Destino</p>
                    <Select value={destFilter} onValueChange={setDestFilter}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas</SelectItem>
                        {destCities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <Checkbox checked={onlyConsolidable} onCheckedChange={(v) => setOnlyConsolidable(!!v)} />
                  <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-violet-500" />Solo consolidables</span>
                </label>
                {activeFilters > 0 && (
                  <button onClick={clearFilters} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <X className="h-3 w-3" />Limpiar filtros ({activeFilters})
                  </button>
                )}
              </div>
            )}

            {(q || activeFilters > 0) && (
              <p className="text-[11px] text-muted-foreground mb-2">{filtered.length} de {plannableOrders.length} órdenes</p>
            )}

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
                const isExpanded = expanded.has(o.id);
                const inGroup = consolidableIds.has(o.id);
                return (
                  <div key={o.id} className={cn(
                    "rounded-lg border transition-colors",
                    isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  )}>
                    <div className="flex items-start gap-2.5 p-3">
                      <Checkbox checked={isSelected} onCheckedChange={() => toggle(o.id)} className="mt-0.5" />
                      <button type="button" onClick={() => toggle(o.id)} className="flex-1 min-w-0 text-left">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-primary">{o.code}</span>
                          <div className="flex items-center gap-1">
                            {inGroup && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/50 text-violet-700 dark:text-violet-400 font-medium">
                                consolidable
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">{o.cargo.weightKg.toLocaleString("es-CL")} kg</span>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{o.customerName}</p>
                        <p className="text-xs mt-0.5 flex items-center gap-1">
                          <span className="text-muted-foreground">{o.originCity}</span>
                          <ArrowRight className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
                          <span className="font-medium truncate">{o.destinationCity}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">{o.cargo.volumeM3} m³ · {o.cargo.units} uds</p>
                      </button>
                      <button type="button" onClick={() => toggleExpand(o.id)}
                        className="shrink-0 p-1 -m-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        aria-label={isExpanded ? "Contraer" : "Expandir"} aria-expanded={isExpanded}>
                        <ChevronDown className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-180")} />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="px-3 pb-3 pt-2.5 ml-[26px] space-y-1.5 text-xs border-t border-dashed">
                        <DetailRow icon={<MapPin className="h-3 w-3 text-green-500" />} label="Recogida" value={`${o.origin}, ${o.originCity}`} />
                        <DetailRow icon={<MapPin className="h-3 w-3 text-red-500" />} label="Entrega" value={`${o.destination}, ${o.destinationCity}`} />
                        {o.cargo.description && <DetailRow icon={<Package className="h-3 w-3 text-muted-foreground" />} label="Carga" value={o.cargo.description} />}
                        <DetailRow icon={<Calendar className="h-3 w-3 text-muted-foreground" />} label="Entrega" value={o.scheduledAt ? new Date(o.scheduledAt).toLocaleDateString("es-CL") : "Sin fecha"} />
                        <Link to={`/orders/${o.id}`} className="inline-flex items-center gap-1 text-primary hover:underline pt-0.5">
                          Ver orden completa <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {selected.size > 0 && (
              <div className="mt-3 pt-3 border-t text-xs text-muted-foreground flex justify-between">
                <span><strong className="text-foreground">{selected.size}</strong> seleccionada{selected.size > 1 ? "s" : ""}</span>
                <span><strong className="text-foreground">{totalWeightKg.toLocaleString("es-CL")}</strong> kg · <strong className="text-foreground">{totalVolumeM3.toFixed(1)}</strong> m³</span>
              </div>
            )}
          </Card>
        </div>

        {/* ── Col 2: Vehículos + Conductores + Fit ── */}
        <div className="space-y-3">
          {/* Vehículos con fit score */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <Truck className="h-4 w-4" />Vehículos disponibles
              <span className="ml-1 rounded-full bg-primary/10 text-primary text-xs px-1.5">{availableVehicles.length}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
              {availableVehicles.map((v) => {
                const vfit = vehicleFitMap.get(v.id);
                const isSelected = v.id === vehicleId;
                const fitMeta = vfit ? FIT_META[vfit.level] : null;
                return (
                  <button key={v.id} onClick={() => setVehicleId(v.id === vehicleId ? "" : v.id)}
                    className={cn(
                      "text-left p-2.5 rounded-lg border text-xs transition-colors",
                      isSelected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                    )}>
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <p className="font-semibold">{v.plate}</p>
                      {vfit && fitMeta && (
                        <span className={cn("text-[10px] font-bold px-1 rounded", fitMeta.color, fitMeta.bg)}>
                          {vfit.score}
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground">{v.type}</p>
                    <p className="text-muted-foreground">{(v.capacityKg / 1000).toFixed(0)}t máx</p>
                    {vfit && fitMeta && (
                      <p className={cn("text-[10px] font-medium mt-0.5", fitMeta.color)}>{fitMeta.label}</p>
                    )}
                  </button>
                );
              })}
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

          {/* Fit Assessment — aparece cuando hay vehículo y órdenes seleccionadas */}
          {fitForSelectedVehicle && selected.size > 0 && (
            <Card className={cn("p-4 border-2", FIT_META[fit.level].border)}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Análisis de fit</h3>
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-bold", FIT_META[fit.level].color, FIT_META[fit.level].bg)}>
                  {FIT_META[fit.level].label} · {fit.score}/100
                </span>
              </div>

              {/* Barras de capacidad */}
              <div className="space-y-2 mb-3">
                <CapBar label="Peso" pct={fit.weightPct} />
                <CapBar label="Volumen" pct={fit.volumePct} />
              </div>

              {/* Issues bloqueantes */}
              {fit.issues.map((issue, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-lg px-3 py-2 mb-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />{issue}
                </div>
              ))}

              {/* Warnings */}
              {fit.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2 mb-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />{w}
                </div>
              ))}

              {fit.issues.length === 0 && fit.warnings.length === 0 && (
                <p className="text-xs text-green-700 dark:text-green-400 flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5" />Combinación óptima — sin restricciones
                </p>
              )}
            </Card>
          )}

          {/* Acción */}
          <Card className="p-4">
            {(selectedVehicle || selectedDriver) && (
              <div className="mb-3 text-xs space-y-1">
                {selectedVehicle && <p><span className="text-muted-foreground">Vehículo: </span><span className="font-medium">{selectedVehicle.plate} · {selectedVehicle.type}</span></p>}
                {selectedDriver && <p><span className="text-muted-foreground">Conductor: </span><span className="font-medium">{selectedDriver.name}</span></p>}
                {selected.size > 0 && <p><span className="text-muted-foreground">Órdenes: </span><span className="font-medium">{selected.size} ({totalWeightKg.toLocaleString("es-CL")} kg)</span></p>}
                <Separator className="mt-2" />
              </div>
            )}
            {/* Modo de consolidación (Freight Units) */}
            {selected.size > 1 && (
              <label className="flex items-center gap-2 mb-3 text-sm cursor-pointer select-none">
                <input type="checkbox" checked={consolidate} onChange={(e) => setConsolidate(e.target.checked)} className="h-4 w-4 accent-primary" />
                <span>Consolidar en un solo viaje</span>
                <span className="text-xs text-muted-foreground ml-auto">{consolidate ? "1 viaje multi-parada" : `${selected.size} viajes`}</span>
              </label>
            )}
            <Button className="w-full" disabled={!canDispatch || createTrips.isPending} onClick={handleDispatch}>
              {createTrips.isPending
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creando viajes…</>
                : <><CheckCircle className="h-4 w-4 mr-2" />{consolidate && selected.size > 1 ? "Crear viaje consolidado" : `Crear viaje${selected.size > 1 ? `s (${selected.size})` : ""}`}</>
              }
            </Button>
            {!vehicleId && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona un vehículo</p>}
            {vehicleId && !driverId && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona un conductor</p>}
            {vehicleId && driverId && selected.size === 0 && <p className="text-xs text-muted-foreground text-center mt-2">Selecciona al menos una orden</p>}
            {fitForSelectedVehicle && fit.level === "no_apto" && (
              <p className="text-xs text-red-600 dark:text-red-400 text-center mt-2 flex items-center justify-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />Corrije los problemas de fit antes de despachar
              </p>
            )}
          </Card>
        </div>

        {/* ── Col 3: Mapa / Consolidación / Fill rate ── */}
        <div className="space-y-3">
          {/* Tabs */}
          <div className="flex gap-0 border-b">
            {([
              { key: "mapa",         label: "Mapa",           icon: <Truck className="h-3 w-3" /> },
              { key: "consolidacion",label: "Consolidación",   icon: <Layers className="h-3 w-3" /> },
              { key: "fillrate",     label: "Fill Rate",       icon: <BarChart3 className="h-3 w-3" /> },
            ] as { key: RightTab; label: string; icon: React.ReactNode }[]).map((t) => (
              <button key={t.key} onClick={() => setRightTab(t.key)}
                className={cn(
                  "flex items-center gap-1 px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors",
                  rightTab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                )}>
                {t.icon}{t.label}
                {t.key === "consolidacion" && consolidation.length > 0 && (
                  <span className="ml-1 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400 text-[10px] px-1.5">{consolidation.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* Mapa */}
          {rightTab === "mapa" && (
            <>
              <Card className="overflow-hidden h-72">
                <MapView markers={markers} polylines={polylines} center={mapCenter} zoom={selected.size > 0 ? 8 : 6} />
              </Card>
              {selected.size === 0 && (
                <Card className="p-4 text-center text-muted-foreground">
                  <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Selecciona órdenes para ver las rutas en el mapa</p>
                </Card>
              )}
            </>
          )}

          {/* Consolidación */}
          {rightTab === "consolidacion" && (
            <div className="space-y-2">
              {consolidation.length === 0 ? (
                <Card className="p-6 text-center text-muted-foreground">
                  <Layers className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Sin órdenes consolidables en el mismo corredor</p>
                </Card>
              ) : (
                consolidation.map((g) => {
                  const sm = SAVINGS_META[g.savingsPotential];
                  const allSelected = g.orders.every((o) => selected.has(o.id));
                  return (
                    <Card key={g.corridor} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <Zap className="h-3.5 w-3.5 text-violet-500" />
                            {g.corridor}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {g.orders.length} órdenes · {(g.totalWeightKg / 1000).toFixed(1)} t · {g.totalVolumeM3.toFixed(1)} m³
                          </p>
                        </div>
                        <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", sm.color, sm.bg)}>
                          {sm.label}
                        </span>
                      </div>

                      <div className="space-y-1 mb-3">
                        {g.orders.map((o) => (
                          <div key={o.id} className="flex items-center justify-between text-xs">
                            <span className={cn("font-medium", selected.has(o.id) ? "text-primary" : "text-muted-foreground")}>{o.code}</span>
                            <span className="text-muted-foreground">{o.customerName.split(" ")[0]} · {o.cargo.weightKg.toLocaleString("es-CL")} kg</span>
                          </div>
                        ))}
                      </div>

                      <Button
                        variant={allSelected ? "outline" : "default"}
                        size="sm" className="w-full text-xs h-7"
                        onClick={() => {
                          setSelected((prev) => {
                            const next = new Set(prev);
                            if (allSelected) g.orders.forEach((o) => next.delete(o.id));
                            else g.orders.forEach((o) => next.add(o.id));
                            return next;
                          });
                        }}
                      >
                        {allSelected ? "Deseleccionar grupo" : "Seleccionar grupo"}
                      </Button>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {/* Fill Rate */}
          {rightTab === "fillrate" && (
            <div className="space-y-3">
              <Card className="p-4">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4" />Fill Rate histórico
                </h3>
                <div className="flex items-end gap-1 mb-3">
                  <span className={cn("text-3xl font-bold", avgFR >= 70 ? "text-green-600" : avgFR >= 50 ? "text-amber-600" : "text-red-600")}>{avgFR}%</span>
                  <span className="text-xs text-muted-foreground mb-1">promedio</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-4">
                  <div className={cn("h-full rounded-full", avgFR >= 70 ? "bg-green-500" : avgFR >= 50 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${avgFR}%` }} />
                </div>

                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {fillRates.map((fr) => {
                    const trip = allTrips.find((t) => t.id === fr.tripId);
                    return (
                      <div key={fr.tripId} className="flex items-center gap-2 text-xs">
                        <Link to={`/trips/${fr.tripId}`} className="text-primary hover:underline font-medium w-28 shrink-0 truncate">
                          {trip?.code ?? fr.tripId}
                        </Link>
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn("h-full rounded-full", fr.pct >= 70 ? "bg-green-500" : fr.pct >= 40 ? "bg-amber-500" : "bg-red-400")}
                            style={{ width: `${fr.pct}%` }}
                          />
                        </div>
                        <span className={cn("w-8 text-right font-medium shrink-0", fr.pct >= 70 ? "text-green-600" : fr.pct >= 40 ? "text-amber-600" : "text-red-600")}>
                          {fr.pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* Viajes creados esta sesión */}
          {sessionTrips.length > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4 text-green-600" />Creados esta sesión
                <span className="ml-1 rounded-full bg-green-100 dark:bg-green-950/50 text-green-700 dark:text-green-400 text-xs px-1.5">{sessionTrips.length}</span>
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
        </div>
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, unit, highlight, positive }: {
  icon: React.ReactNode; label: string; value: number; unit: string; highlight?: boolean; positive?: boolean;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">{icon} {label}</div>
      <p className={cn("text-2xl font-bold", highlight ? (positive ? "text-violet-600" : "text-amber-600") : "text-foreground")}>
        {value}<span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span>
      </p>
    </Card>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-1.5">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="text-muted-foreground shrink-0">{label}:</span>
      <span className="font-medium break-words min-w-0">{value}</span>
    </div>
  );
}

function CapBar({ label, pct }: { label: string; pct: number }) {
  const over = pct > 100;
  const display = Math.min(pct, 100);
  return (
    <div className="text-xs">
      <div className="flex justify-between mb-0.5">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("font-medium", over ? "text-red-600" : pct > 90 ? "text-amber-600" : "text-foreground")}>
          {pct.toFixed(0)}%{over ? " ⚠" : ""}
        </span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", over ? "bg-red-500" : pct > 90 ? "bg-amber-500" : "bg-green-500")}
          style={{ width: `${display}%` }}
        />
      </div>
    </div>
  );
}
