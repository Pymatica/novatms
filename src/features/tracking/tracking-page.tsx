import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Truck, AlertTriangle, CheckCircle2, Clock, Gauge,
  Phone, MapPin, ArrowRight, Activity, Search, X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { routes } from "@/mocks/routes-geo";
import { useLiveFleet, type LiveVehicle } from "./use-live-positions";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "en_curso" | "retrasado" | "programado";

const STATUS_META = {
  programado: { label: "Programado", color: "#94a3b8", badge: "secondary" as const },
  en_curso:   { label: "En ruta",    color: "#3b82f6", badge: "default" as const },
  retrasado:  { label: "Retrasado",  color: "#f97316", badge: "destructive" as const },
  completado: { label: "Completado", color: "#22c55e", badge: "default" as const },
};

const fmtEta = (m: number) => m <= 0 ? "Llegó" : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
const fmtSpeed = (s: number) => `${Math.round(s)} km/h`;
const fmtKm = (km: number, progress: number) => `${(km * progress / 100).toFixed(0)} / ${km.toFixed(0)} km`;

export function TrackingPage() {
  const fleet = useLiveFleet();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const selected = fleet.find((v) => v.vehicleId === selectedId) ?? null;

  const filtered = useMemo(() => fleet.filter((v) => {
    if (statusFilter !== "all" && v.status !== statusFilter) return false;
    const q = search.toLowerCase();
    if (q && !v.plate.toLowerCase().includes(q) && !v.driverName.toLowerCase().includes(q) && !v.destinationCity.toLowerCase().includes(q)) return false;
    return true;
  }), [fleet, statusFilter, search]);

  // KPIs
  const active    = fleet.filter((v) => v.status === "en_curso" || v.status === "retrasado");
  const enRuta    = fleet.filter((v) => v.status === "en_curso");
  const retrasados = fleet.filter((v) => v.status === "retrasado");
  const avgSpeed  = active.length ? Math.round(active.reduce((s, v) => s + v.speedKmh, 0) / active.length) : 0;

  // Map markers — selected vehicle gets larger ring
  const markers: MapMarker[] = useMemo(() => fleet.map((v) => ({
    id: v.vehicleId,
    lat: v.lat, lng: v.lng,
    label: v.plate,
    sublabel: `${v.driverName} · ${fmtSpeed(v.speedKmh)}`,
    type: "vehicle",
    color: STATUS_META[v.status].color,
    selected: v.vehicleId === selectedId,
  })), [fleet, selectedId]);

  // Polylines — colored by the "worst" status of vehicles on that route
  const polylines: MapPolyline[] = useMemo(() => routes.map((r) => {
    const onRoute = fleet.filter((v) => v.routeId === r.id);
    const color = onRoute.some((v) => v.status === "retrasado")
      ? "#f97316"
      : onRoute.some((v) => v.status === "en_curso")
      ? "#3b82f6"
      : "#94a3b8";
    return { id: r.id, path: r.path, color, weight: 3 };
  }), [fleet]);

  const flyTo = selected
    ? { center: [selected.lat, selected.lng] as [number, number], zoom: 10 }
    : undefined;

  const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: "all",       label: "Todos",       count: fleet.length },
    { key: "en_curso",  label: "En ruta",     count: enRuta.length },
    { key: "retrasado", label: "Retrasados",  count: retrasados.length },
    { key: "programado",label: "Programados", count: fleet.filter((v) => v.status === "programado").length },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] gap-3">
      <PageHeader
        title="Centro de Control GPS"
        subtitle={`${active.length} vehículos activos · actualización en tiempo real`}
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
        <KpiCard icon={<Truck className="h-5 w-5 text-primary" />} label="Flota activa" value={String(active.length)} sub={`de ${fleet.length} programados`} />
        <KpiCard icon={<Activity className="h-5 w-5 text-blue-500" />} label="En ruta" value={String(enRuta.length)} sub="sin novedades" color="blue" />
        <KpiCard icon={<AlertTriangle className="h-5 w-5 text-orange-500" />} label="Retrasados" value={String(retrasados.length)} sub={retrasados.length > 0 ? "requieren atención" : "sin retrasos"} color={retrasados.length > 0 ? "orange" : undefined} />
        <KpiCard icon={<Gauge className="h-5 w-5 text-violet-500" />} label="Vel. promedio" value={`${avgSpeed} km/h`} sub="flota activa" />
      </div>

      {/* Alert strip — retrasados */}
      {retrasados.length > 0 && (
        <div className="flex gap-2 flex-wrap shrink-0">
          {retrasados.map((v) => (
            <button
              key={v.vehicleId}
              onClick={() => setSelectedId(v.vehicleId === selectedId ? null : v.vehicleId)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-colors",
                "bg-orange-50 border-orange-200 hover:bg-orange-100 dark:bg-orange-950/40 dark:border-orange-800",
                v.vehicleId === selectedId && "ring-2 ring-orange-400",
              )}
            >
              <AlertTriangle className="h-3 w-3 text-orange-500" />
              <span className="font-bold text-orange-700 dark:text-orange-300">{v.plate}</span>
              <span className="text-orange-600 dark:text-orange-400">{v.routeName}</span>
              <span className="text-orange-500">ETA {fmtEta(v.etaMinutes)}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main layout: map + sidebar */}
      <div className="grid lg:grid-cols-4 gap-3 flex-1 min-h-0">
        {/* Map */}
        <Card className="lg:col-span-3 overflow-hidden">
          <MapView markers={markers} polylines={polylines} center={[-33.45, -71.0]} zoom={6} flyTo={flyTo} />
        </Card>

        {/* Sidebar */}
        <Card className="flex flex-col min-h-0 overflow-hidden">
          {/* Search + filter */}
          <div className="p-3 border-b shrink-0">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                className="pl-8 h-8 text-xs"
                placeholder="Buscar patente, conductor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-2.5">
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
            <div className="flex gap-1 mt-2 flex-wrap">
              {filterTabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setStatusFilter(t.key)}
                  className={cn(
                    "px-2 py-0.5 rounded-full text-xs font-medium transition-colors",
                    statusFilter === t.key
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  {t.label} {t.count > 0 && <span className="opacity-70">({t.count})</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Vehicle list */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filtered.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-8">Sin vehículos</p>
            )}
            {filtered.map((v) => (
              <VehicleCard
                key={v.vehicleId}
                vehicle={v}
                selected={v.vehicleId === selectedId}
                onSelect={() => setSelectedId(v.vehicleId === selectedId ? null : v.vehicleId)}
              />
            ))}
          </div>

          {/* Selected vehicle detail */}
          {selected && (
            <div className="border-t shrink-0">
              <SelectedDetail vehicle={selected} onClose={() => setSelectedId(null)} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function KpiCard({ icon, label, value, sub, color }: {
  icon: React.ReactNode; label: string; value: string; sub?: string; color?: "blue" | "orange";
}) {
  return (
    <Card className="p-3">
      <div className="flex items-start justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn(
        "text-2xl font-bold mt-1",
        color === "blue" && "text-blue-600",
        color === "orange" && "text-orange-500",
      )}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}

function VehicleCard({ vehicle: v, selected, onSelect }: { vehicle: LiveVehicle; selected: boolean; onSelect: () => void }) {
  const meta = STATUS_META[v.status];
  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full text-left p-2.5 rounded-lg border transition-all text-xs",
        selected ? "border-primary bg-primary/5 shadow-sm" : "border-transparent hover:bg-muted/60",
      )}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 rounded-full shrink-0"
            style={{ background: meta.color }}
          />
          <span className="font-bold text-sm">{v.plate}</span>
          {v.incidentCount > 0 && (
            <span className="h-4 w-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold">
              {v.incidentCount}
            </span>
          )}
        </div>
        <Badge variant={meta.badge} className="text-[10px] px-1.5 py-0">{meta.label}</Badge>
      </div>

      <p className="text-muted-foreground truncate mb-1.5">{v.driverName}</p>

      <div className="flex items-center justify-between text-muted-foreground mb-1.5">
        <span className="flex items-center gap-1">
          <MapPin className="h-3 w-3" /> {v.destinationCity || v.routeName.split("→")[1]?.trim()}
        </span>
        <span>{fmtSpeed(v.speedKmh)}</span>
      </div>

      {v.status !== "programado" && (
        <>
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden mb-1">
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${v.progress}%`, background: meta.color }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{fmtKm(v.distanceKm, v.progress)}</span>
            <span className="flex items-center gap-0.5">
              <Clock className="h-2.5 w-2.5" /> {fmtEta(v.etaMinutes)}
            </span>
          </div>
        </>
      )}
    </button>
  );
}

function SelectedDetail({ vehicle: v, onClose }: { vehicle: LiveVehicle; onClose: () => void }) {
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-1.5">
          <Truck className="h-4 w-4 text-primary" /> {v.plate} · {v.tripCode}
        </h3>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <InfoRow icon={<Activity className="h-3 w-3 text-primary" />} label="Velocidad" value={fmtSpeed(v.speedKmh)} />
        <InfoRow icon={<Clock className="h-3 w-3 text-primary" />} label="ETA" value={fmtEta(v.etaMinutes)} />
        <InfoRow icon={<MapPin className="h-3 w-3 text-blue-500" />} label="Origen" value={v.originCity || "—"} />
        <InfoRow icon={<MapPin className="h-3 w-3 text-red-500" />} label="Destino" value={v.destinationCity || "—"} />
      </div>

      {v.incidentCount > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 dark:bg-red-950/30 rounded px-2 py-1.5">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>{v.incidentCount} incidente{v.incidentCount > 1 ? "s" : ""} registrado{v.incidentCount > 1 ? "s" : ""}</span>
        </div>
      )}

      <Separator />

      <div className="text-xs space-y-1.5">
        <p className="font-medium">{v.driverName}</p>
        {v.driverPhone && (
          <a href={`tel:${v.driverPhone}`} className="flex items-center gap-1.5 text-primary hover:underline">
            <Phone className="h-3 w-3" /> {v.driverPhone}
          </a>
        )}
      </div>

      <div className="flex gap-2">
        <Link to={`/trips/${v.tripId}`} className="flex-1">
          <button className="w-full text-xs py-1.5 px-2 rounded border border-border hover:bg-muted/60 flex items-center justify-center gap-1 transition-colors">
            Ver viaje <ArrowRight className="h-3 w-3" />
          </button>
        </Link>
        <Link to={`/orders/${v.orderId}`} className="flex-1">
          <button className="w-full text-xs py-1.5 px-2 rounded border border-border hover:bg-muted/60 flex items-center justify-center gap-1 transition-colors">
            Ver orden <ArrowRight className="h-3 w-3" />
          </button>
        </Link>
      </div>

      {v.status === "en_curso" && (
        <div className="flex items-center gap-1.5 text-xs text-green-600 bg-green-50 dark:bg-green-950/30 rounded px-2 py-1.5">
          <CheckCircle2 className="h-3 w-3 shrink-0" /> En ruta sin novedades
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
