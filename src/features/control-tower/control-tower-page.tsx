import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, ShieldAlert, ShieldCheck, TrendingUp, TrendingDown,
  Truck, Clock, Target, Gauge, Radio, ArrowRight, CircleDot, Wrench,
  ListOrdered, ChevronRight,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTrips, useIncidents, useDashboard, useVehicles, useActiveTrips } from "@/lib/api/hooks";
import { useLiveFleet } from "@/features/tracking/use-live-positions";
import { routes } from "@/mocks/routes-geo";
import {
  slaRiskScore, riskLevel, operationalStatus, fleetUtilization, planAttainment,
  type RiskLevel, type OpsLevel,
} from "./control-tower-metrics";
import {
  delayLevel, stopAlertLevel, tripHealthScore,
  eventLabel, eventIcon, DELAY_META, STOP_META,
  type DelayLevel, type StopAlertLevel,
} from "@/features/trips/trip-metrics";
import { cn } from "@/lib/utils";
import type { Trip } from "@/mocks/types";

const OPS_META: Record<OpsLevel, { label: string; bg: string; text: string; ring: string; icon: React.ReactNode }> = {
  normal:  { label: "OPERACIÓN NORMAL",  bg: "bg-green-50 dark:bg-green-950/40",  text: "text-green-700 dark:text-green-300",  ring: "border-green-300 dark:border-green-800",  icon: <ShieldCheck className="h-6 w-6" /> },
  alerta:  { label: "EN ALERTA",          bg: "bg-amber-50 dark:bg-amber-950/40",  text: "text-amber-700 dark:text-amber-300",  ring: "border-amber-300 dark:border-amber-800",  icon: <AlertTriangle className="h-6 w-6" /> },
  critico: { label: "ESTADO CRÍTICO",     bg: "bg-red-50 dark:bg-red-950/40",      text: "text-red-700 dark:text-red-300",      ring: "border-red-300 dark:border-red-800",      icon: <ShieldAlert className="h-6 w-6" /> },
};

const RISK_META: Record<RiskLevel, { label: string; color: string; bg: string; dot: string }> = {
  alto:  { label: "Alto",  color: "text-red-600",    bg: "bg-red-100 dark:bg-red-950/50",     dot: "#ef4444" },
  medio: { label: "Medio", color: "text-amber-600",  bg: "bg-amber-100 dark:bg-amber-950/50", dot: "#f59e0b" },
  bajo:  { label: "Bajo",  color: "text-green-600",  bg: "bg-green-100 dark:bg-green-950/50", dot: "#22c55e" },
};

const HEALTH_COLOR = (score: number) =>
  score >= 85 ? "text-green-600" : score >= 60 ? "text-amber-600" : "text-red-600";

const STATUS_COLOR: Record<string, string> = {
  en_curso: "#3b82f6", retrasado: "#f97316", programado: "#94a3b8", completado: "#22c55e",
};

const fmtEta = (m: number) => m <= 0 ? "Llegó" : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });

export function ControlTowerPage() {
  const { data: trips = [] } = useTrips();
  const { data: activeTrips = [] } = useActiveTrips();
  const { data: incidents = [] } = useIncidents();
  const { data: dashboard } = useDashboard();
  const kpis = dashboard?.kpis ?? [];
  const { data: vehicles = [] } = useVehicles();
  const charts = dashboard ? { deliveriesByDay: dashboard.deliveriesByDay, fleetStatus: dashboard.fleetStatus } : undefined;
  const fleet = useLiveFleet();

  const [now, setNow] = useState(new Date());
  const [selectedTripId, setSelectedTripId] = useState<string>("");

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Index active trips for O(1) join
  const activeTripMap = useMemo(
    () => new Map<string, Trip>(activeTrips.map((t) => [t.id, t])),
    [activeTrips],
  );

  // ── Exception queue: viajes activos rankeados por riesgo de SLA ──
  const riskQueue = useMemo(() => {
    return fleet
      .filter((v) => v.status === "en_curso" || v.status === "retrasado")
      .map((v) => {
        const score = slaRiskScore({
          status: v.status, progress: v.progress, etaMinutes: v.etaMinutes, incidentCount: v.incidentCount,
        });
        const liveTrip = activeTripMap.get(v.tripId);
        const delayMin = liveTrip?.delayMinutes ?? 0;
        const stoppedMin = liveTrip?.stoppedSinceMinutes;
        const incCount = liveTrip?.incidentCount ?? v.incidentCount;
        return {
          ...v,
          riskScore: score,
          risk: riskLevel(score),
          delayMin,
          stoppedMin,
          delayLvl: delayLevel(delayMin) as DelayLevel,
          stopLvl: stopAlertLevel(stoppedMin, v.status) as StopAlertLevel,
          health: tripHealthScore({ delayMinutes: delayMin, stoppedSinceMinutes: stoppedMin, incidentCount: incCount, status: v.status }),
          liveTrip,
        };
      })
      .sort((a, b) => b.riskScore - a.riskScore);
  }, [fleet, activeTripMap]);

  // Auto-select first critical/delayed trip when queue loads
  useEffect(() => {
    if (!selectedTripId && riskQueue.length > 0) {
      setSelectedTripId(riskQueue[0].tripId);
    }
  }, [riskQueue, selectedTripId]);

  const highRiskCount = riskQueue.filter((v) => v.risk === "alto").length;
  const delayedCount = fleet.filter((v) => v.status === "retrasado").length;
  const stoppedCount = activeTrips.filter((t) => (t.stoppedSinceMinutes ?? 0) >= 45).length;

  // ── Incidencias activas ──
  const openIncidents = incidents.filter((i) => !i.resolved);
  const criticalIncidents = openIncidents.filter((i) => i.severity === "critica").length;

  // ── KPIs ──
  const otif = kpis.find((k) => k.id === "otif");
  const punct = kpis.find((k) => k.id === "deliv");
  const fleetKpi = kpis.find((k) => k.id === "fleet");
  const cpk = kpis.find((k) => k.id === "cpk");

  // ── Estado operacional compuesto ──
  const ops = operationalStatus({
    delayedCount,
    criticalIncidents,
    highRiskCount,
    otifValue: otif?.value ?? 100,
    otifTarget: otif?.target ?? 0,
  });
  const opsMeta = OPS_META[ops.level];

  // ── Utilización de flota ──
  const util = fleetUtilization(vehicles);

  // ── Throughput del día ──
  const today = charts?.deliveriesByDay?.[charts.deliveriesByDay.length - 1];
  const attainment = today ? planAttainment(today.entregas, today.planificadas) : 0;

  // ── Mapa ──
  const markers: MapMarker[] = useMemo(() => fleet.map((v) => ({
    id: v.vehicleId, lat: v.lat, lng: v.lng,
    label: v.plate, sublabel: `${v.driverName} · ${Math.round(v.speedKmh)} km/h`,
    type: "vehicle", color: v.tripId === selectedTripId ? "#8b5cf6" : (STATUS_COLOR[v.status] ?? "#3b82f6"),
  })), [fleet, selectedTripId]);

  const polylines: MapPolyline[] = useMemo(() => routes.map((r) => {
    const on = fleet.filter((v) => v.routeId === r.id);
    const color = on.some((v) => v.status === "retrasado") ? "#f97316"
      : on.some((v) => v.status === "en_curso") ? "#3b82f6" : "#94a3b8";
    return { id: r.id, path: r.path, color, weight: 3 };
  }), [fleet]);

  // ── Timeline del viaje seleccionado ──
  const selectedTrip = activeTripMap.get(selectedTripId);

  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        title="Torre de Control"
        subtitle="Centro de mando de operaciones · gestión por excepción"
        action={
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-green-600">
              <Radio className="h-3.5 w-3.5 animate-pulse" /> En vivo
            </span>
            <span className="font-mono text-muted-foreground tabular-nums">
              {now.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          </div>
        }
      />

      {/* Banner de estado operacional */}
      <Card className={cn("p-4 border-2 flex items-center justify-between", opsMeta.bg, opsMeta.ring)}>
        <div className={cn("flex items-center gap-3", opsMeta.text)}>
          {opsMeta.icon}
          <div>
            <p className="text-lg font-bold tracking-tight">{opsMeta.label}</p>
            <p className="text-xs opacity-80">{ops.reason}</p>
          </div>
        </div>
        <div className="flex gap-6 text-center">
          <SignalStat label="Retrasados" value={delayedCount} alert={delayedCount > 0} />
          <SignalStat label="Parados" value={stoppedCount} alert={stoppedCount > 0} />
          <SignalStat label="Riesgo alto" value={highRiskCount} alert={highRiskCount > 0} />
          <SignalStat label="Inc. críticas" value={criticalIncidents} alert={criticalIncidents > 0} />
          <SignalStat label="Activos" value={riskQueue.length} />
        </div>
      </Card>

      {/* KPI ejecutivos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiTile kpi={otif} icon={<Target className="h-4 w-4" />} title="OTIF" hint="On-Time In-Full" />
        <KpiTile kpi={punct} icon={<Clock className="h-4 w-4" />} title="Puntualidad" hint="Entregas a tiempo" />
        <KpiTile kpi={fleetKpi} icon={<Gauge className="h-4 w-4" />} title="Utilización" hint="Flota en ruta" liveValue={util.utilizationPct} />
        <KpiTile kpi={cpk} icon={<Activity className="h-4 w-4" />} title="Coste / km" hint="CPK operacional" invertTrend />
      </div>

      {/* Layout principal: mapa + lista · timeline + fleet + incidentes */}
      <div className="grid lg:grid-cols-3 gap-3">
        {/* Columna izquierda: mapa + cola de prioridad con estado en tiempo real */}
        <div className="lg:col-span-2 space-y-3">
          <Card className="overflow-hidden h-80">
            <MapView markers={markers} polylines={polylines} center={[-33.8, -71.3]} zoom={6} />
          </Card>

          {/* Cola de prioridad con salud en tiempo real */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Cola de prioridad
                <span className="text-xs font-normal text-muted-foreground">· click para ver timeline</span>
              </h3>
              <Link to="/tracking" className="text-xs text-primary hover:underline flex items-center gap-1">
                Ver tracking <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {riskQueue.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">Sin viajes activos</p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {riskQueue.slice(0, 10).map((v) => {
                  const rm = RISK_META[v.risk];
                  const dm = DELAY_META[v.delayLvl];
                  const sm = STOP_META[v.stopLvl];
                  const isSelected = v.tripId === selectedTripId;
                  return (
                    <button
                      key={v.vehicleId}
                      onClick={() => setSelectedTripId(v.tripId)}
                      className={cn(
                        "w-full text-left flex items-center gap-3 p-2 rounded-lg transition-colors text-xs",
                        isSelected
                          ? "bg-violet-50 dark:bg-violet-950/30 ring-1 ring-violet-300 dark:ring-violet-700"
                          : "hover:bg-muted/60",
                      )}
                    >
                      {/* Score de riesgo */}
                      <div className="flex flex-col items-center w-9 shrink-0">
                        <span className="text-base font-bold leading-none" style={{ color: rm.dot }}>{v.riskScore}</span>
                        <span className="text-[9px] uppercase tracking-wide text-muted-foreground">riesgo</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                          <span className="font-bold">{v.plate}</span>
                          <span className={cn("px-1.5 rounded-full text-[10px] font-semibold", rm.color, rm.bg)}>{rm.label}</span>
                          {v.delayLvl !== "normal" && (
                            <span className={cn("px-1.5 rounded-full text-[10px] font-semibold", dm.color, dm.bg)}>
                              +{v.delayMin}m
                            </span>
                          )}
                          {v.stopLvl !== "ok" && (
                            <span className={cn("px-1.5 rounded-full text-[10px] font-semibold", sm.color, sm.bg)}>
                              {sm.label}
                            </span>
                          )}
                          {v.incidentCount > 0 && (
                            <span className="flex items-center gap-0.5 text-red-500 text-[10px]">
                              <AlertTriangle className="h-2.5 w-2.5" />{v.incidentCount}
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground truncate">
                          {v.driverName} · {v.routeName}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        {/* Health score */}
                        <p className={cn("text-sm font-bold tabular-nums", HEALTH_COLOR(v.health))}>{v.health}</p>
                        <p className="text-[9px] uppercase tracking-wide text-muted-foreground mb-1">salud</p>
                        <div className="w-16 h-1 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${v.progress}%`, background: STATUS_COLOR[v.status] }} />
                        </div>
                      </div>

                      {isSelected && <ChevronRight className="h-3 w-3 text-violet-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Columna derecha */}
        <div className="space-y-3">
          {/* Utilización de flota */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <Truck className="h-4 w-4" /> Estado de flota
            </h3>
            <div className="flex items-end gap-1 mb-3">
              <span className="text-3xl font-bold">{util.utilizationPct}%</span>
              <span className="text-xs text-muted-foreground mb-1">utilización</span>
            </div>
            <div className="space-y-2">
              <FleetBar label="En ruta" value={util.enRuta} total={util.total} color="#3b82f6" icon={<CircleDot className="h-3 w-3 text-blue-500" />} />
              <FleetBar label="Disponible" value={util.disponible} total={util.total} color="#22c55e" icon={<CircleDot className="h-3 w-3 text-green-500" />} />
              <FleetBar label="Mantenimiento" value={util.mantenimiento} total={util.total} color="#f59e0b" icon={<Wrench className="h-3 w-3 text-amber-500" />} />
            </div>
          </Card>

          {/* Timeline del viaje seleccionado */}
          {selectedTrip ? (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm flex items-center gap-1.5">
                  <ListOrdered className="h-4 w-4 text-violet-500" />
                  Timeline · <span className="text-muted-foreground font-normal">{selectedTrip.code}</span>
                </h3>
                <Link
                  to={`/trips/${selectedTrip.id}`}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  Detalle <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {/* Estado resumen del viaje */}
              <div className="flex items-center gap-2 mb-3 text-xs">
                {selectedTrip.delayMinutes && selectedTrip.delayMinutes > 0 && (
                  <span className={cn(
                    "px-2 py-0.5 rounded-full font-semibold",
                    DELAY_META[delayLevel(selectedTrip.delayMinutes)].color,
                    DELAY_META[delayLevel(selectedTrip.delayMinutes)].bg,
                  )}>
                    +{selectedTrip.delayMinutes} min
                  </span>
                )}
                {selectedTrip.stoppedSinceMinutes && selectedTrip.stoppedSinceMinutes > 0 && (
                  <span className={cn(
                    "px-2 py-0.5 rounded-full font-semibold",
                    STOP_META[stopAlertLevel(selectedTrip.stoppedSinceMinutes, selectedTrip.status)].color,
                    STOP_META[stopAlertLevel(selectedTrip.stoppedSinceMinutes, selectedTrip.status)].bg,
                  )}>
                    Parado {selectedTrip.stoppedSinceMinutes}m
                  </span>
                )}
              </div>

              {/* Eventos del viaje */}
              {selectedTrip.events.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center">Sin eventos registrados</p>
              ) : (
                <div className="relative pl-5 space-y-3 max-h-56 overflow-y-auto">
                  {/* Línea vertical */}
                  <div className="absolute left-2 top-0 bottom-0 w-px bg-border" />

                  {[...selectedTrip.events].reverse().map((ev, idx) => (
                    <div key={ev.id} className="relative text-xs">
                      {/* Dot */}
                      <span className="absolute -left-[13px] top-0.5 h-2 w-2 rounded-full border-2 border-background bg-muted-foreground/60" />
                      <div className="flex items-start gap-1.5">
                        <span className="text-base leading-none">{eventIcon(ev.type)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-tight">{eventLabel(ev.type)}</p>
                          {ev.note && (
                            <p className="text-muted-foreground leading-tight mt-0.5 line-clamp-2">{ev.note}</p>
                          )}
                          <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                            {fmtTime(ev.timestamp)}
                            {!ev.auto && " · operador"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ) : (
            today && (
              <Card className="p-4">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
                  <Target className="h-4 w-4" /> Plan del día
                </h3>
                <div className="flex items-end gap-1 mb-2">
                  <span className="text-3xl font-bold">{attainment}%</span>
                  <span className="text-xs text-muted-foreground mb-1">cumplimiento</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-2">
                  <div
                    className={cn("h-full rounded-full transition-all", attainment >= 100 ? "bg-green-500" : attainment >= 90 ? "bg-blue-500" : "bg-amber-500")}
                    style={{ width: `${Math.min(attainment, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">{today.entregas}</strong> entregas de <strong className="text-foreground">{today.planificadas}</strong> planificadas
                </p>
              </Card>
            )
          )}

          {/* Plan del día cuando hay timeline visible */}
          {selectedTrip && today && (
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Target className="h-3 w-3" /> Plan del día
                </span>
                <span className={cn("text-sm font-bold", attainment >= 90 ? "text-green-600" : "text-amber-600")}>
                  {attainment}%
                </span>
              </div>
              <div className="w-full h-1 bg-muted rounded-full overflow-hidden mt-1.5">
                <div
                  className={cn("h-full rounded-full", attainment >= 100 ? "bg-green-500" : attainment >= 90 ? "bg-blue-500" : "bg-amber-500")}
                  style={{ width: `${Math.min(attainment, 100)}%` }}
                />
              </div>
            </Card>
          )}

          {/* Incidencias críticas/activas */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-red-500" /> Incidencias activas
              </h3>
              <Link to="/incidents" className="text-xs text-primary hover:underline">Ver todas</Link>
            </div>
            {openIncidents.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center flex items-center justify-center gap-1">
                <ShieldCheck className="h-4 w-4 text-green-500" /> Sin incidencias abiertas
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {openIncidents
                  .slice()
                  .sort((a, b) => sevWeight(b.severity) - sevWeight(a.severity))
                  .slice(0, 5)
                  .map((i) => (
                    <Link key={i.id} to="/incidents" className="block border-l-2 pl-2 py-0.5 hover:bg-muted/40 rounded-r transition-colors"
                      style={{ borderColor: sevColor(i.severity) }}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium truncate">{i.type}</span>
                        <Badge variant={i.severity === "critica" || i.severity === "alta" ? "destructive" : "secondary"} className="text-[10px] px-1.5 shrink-0">
                          {i.severity}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">{i.vehiclePlate} · {i.driverName}</p>
                    </Link>
                  ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function sevWeight(s: string): number {
  return { critica: 4, alta: 3, media: 2, baja: 1 }[s] ?? 0;
}
function sevColor(s: string): string {
  return { critica: "#ef4444", alta: "#f97316", media: "#f59e0b", baja: "#94a3b8" }[s] ?? "#94a3b8";
}

function SignalStat({ label, value, alert }: { label: string; value: number; alert?: boolean }) {
  return (
    <div>
      <p className={cn("text-2xl font-bold tabular-nums", alert ? "text-red-500" : "text-foreground")}>{value}</p>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}

function KpiTile({ kpi, icon, title, hint, liveValue, invertTrend }: {
  kpi?: { value: number; unit: string; trend: number; target?: number };
  icon: React.ReactNode; title: string; hint: string; liveValue?: number; invertTrend?: boolean;
}) {
  if (!kpi) return <Card className="p-3 animate-pulse h-24" />;
  const displayValue = liveValue ?? kpi.value;
  const positiveTrend = invertTrend ? kpi.trend < 0 : kpi.trend > 0;
  const gap = kpi.target ? displayValue - kpi.target : null;

  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon} {title}</span>
        <span className={cn("flex items-center gap-0.5 text-xs font-medium", positiveTrend ? "text-green-600" : "text-red-500")}>
          {positiveTrend ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {Math.abs(kpi.trend)}{kpi.unit === "%" ? "pp" : ""}
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold">
          {kpi.unit === "$" && "$"}{displayValue}{kpi.unit === "%" && "%"}
        </span>
      </div>
      <div className="flex items-center justify-between mt-0.5">
        <span className="text-[10px] text-muted-foreground">{hint}</span>
        {kpi.target != null && (
          <span className={cn("text-[10px] font-medium", gap != null && gap >= 0 ? "text-green-600" : "text-amber-600")}>
            meta {kpi.target}{kpi.unit === "%" ? "%" : ""} {gap != null && (gap >= 0 ? "✓" : `${gap.toFixed(1)}`)}
          </span>
        )}
      </div>
    </Card>
  );
}

function FleetBar({ label, value, total, color, icon }: {
  label: string; value: number; total: number; color: string; icon: React.ReactNode;
}) {
  const pct = total === 0 ? 0 : (value / total) * 100;
  return (
    <div className="text-xs">
      <div className="flex items-center justify-between mb-0.5">
        <span className="flex items-center gap-1 text-muted-foreground">{icon} {label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
