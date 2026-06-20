import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Gauge, Fuel, Wrench, CircleDollarSign, AlertTriangle, ShieldCheck,
  User, MapPin, Truck, Calendar, Activity, CircleGauge,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useVehicle, useVehicleStats } from "@/lib/api/hooks";
import {
  maintenanceState, complianceState, worstTireStatus, healthScore, healthLevel,
  fuelEfficiency, costPerKm, operatingCost,
  HEALTH_META, STATUS_META, DOC_META, fmtClp, fmtKm,
  type DocStatus, type TireStatus as TireStatusT,
} from "./vehicle-metrics";
import { cn } from "@/lib/utils";

type Tab = "resumen" | "viajes" | "mantenimiento" | "combustible" | "neumaticos" | "costos";
const NOW = new Date("2026-06-17T00:00:00Z");

const TIRE_META: Record<TireStatusT, { label: string; bar: string; text: string }> = {
  ok:       { label: "OK",       bar: "bg-green-500", text: "text-green-600" },
  desgaste: { label: "Desgaste", bar: "bg-amber-400", text: "text-amber-600" },
  cambiar:  { label: "Cambiar",  bar: "bg-red-500",   text: "text-red-600" },
};

export function VehicleDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("resumen");
  const { data: vehicle, isLoading } = useVehicle(id);
  const { data: stats } = useVehicleStats(id);

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!vehicle) return <p className="text-muted-foreground p-4">Vehículo no encontrado.</p>;

  const maint = maintenanceState(vehicle);
  const compliance = complianceState(vehicle, NOW);
  const tire = worstTireStatus((stats?.tires ?? []).map((t) => ({ status: t.status })));
  const score = healthScore({ maintenance: maint.urgency, compliance, tire, inWorkshop: vehicle.status === "mantenimiento" });
  const level = healthLevel(score);
  const hm = HEALTH_META[level];
  const sm = STATUS_META[vehicle.status];

  const efficiency = stats ? fuelEfficiency(stats.fuel.map((f) => ({ odometerKm: f.odometerKm, liters: f.liters }))) : null;
  const distanceForCpk = stats?.fuelDistanceKm ?? 0;
  const cpk = stats ? costPerKm({
    fuelCost: stats.fuelCostTotal,
    maintenanceCost: stats.maintenanceCostTotal,
    tireCost: 0,
    tollCost: stats.tollCostTotal,
    distanceKm: distanceForCpk,
  }) : 0;
  const tco = stats ? operatingCost({ fuelCost: stats.fuelCostTotal, maintenanceCost: stats.maintenanceCostTotal, tireCost: 0, tollCost: stats.tollCostTotal }) : 0;

  // Alertas accionables
  const alerts: string[] = [];
  if (maint.urgency === "vencido") alerts.push(`Mantención vencida hace ${fmtKm(-maint.kmUntil)}`);
  else if (maint.urgency === "próximo") alerts.push(`Mantención próxima: faltan ${fmtKm(maint.kmUntil)}`);
  if (compliance.technical.status === "vencido") alerts.push("Revisión técnica vencida");
  else if (compliance.technical.status === "por_vencer") alerts.push(`Revisión técnica vence en ${compliance.technical.daysUntil} días`);
  if (compliance.permit.status === "vencido") alerts.push("Permiso de circulación vencido");
  else if (compliance.permit.status === "por_vencer") alerts.push(`Permiso de circulación vence en ${compliance.permit.daysUntil} días`);
  if (compliance.insurance.status === "vencido") alerts.push("Seguro vencido");
  else if (compliance.insurance.status === "por_vencer") alerts.push(`Seguro vence en ${compliance.insurance.daysUntil} días`);
  if (tire === "cambiar") alerts.push("Neumáticos requieren cambio");

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: "resumen", label: "Resumen" },
    { key: "viajes", label: "Viajes", count: stats?.trips.length },
    { key: "mantenimiento", label: "Mantenimiento", count: stats?.maintenance.length },
    { key: "combustible", label: "Combustible", count: stats?.fuel.length },
    { key: "neumaticos", label: "Neumáticos", count: stats?.tires.length },
    { key: "costos", label: "Costos" },
  ];

  return (
    <div>
      <button onClick={() => navigate("/vehicles")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Flota
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{vehicle.plate}</h1>
            <span className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
            </span>
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", hm.color, hm.bg)}>Salud {hm.label} · {score}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">{vehicle.brand} {vehicle.model} · {vehicle.type} · {vehicle.year} · VIN {vehicle.vin}</p>
        </div>
        {vehicle.status === "en_ruta" && (
          <Link to="/tracking">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-muted transition-colors">
              <MapPin className="h-4 w-4" /> Ver en mapa
            </button>
          </Link>
        )}
      </div>

      {/* Alert banner */}
      {alerts.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">{alerts.length} alerta{alerts.length > 1 ? "s" : ""} operativa{alerts.length > 1 ? "s" : ""}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {alerts.map((a) => (
              <span key={a} className="px-2 py-0.5 rounded bg-white dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900">{a}</span>
            ))}
          </div>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Odómetro" value={fmtKm(vehicle.odometerKm)} icon={<Gauge className="h-4 w-4 text-blue-500" />} />
        <KpiCard label="Rendimiento" value={efficiency !== null ? `${efficiency} km/L` : "—"} sub={vehicle.fuelType} icon={<Fuel className="h-4 w-4 text-violet-500" />} color="violet" />
        <KpiCard label="Costo por km" value={cpk > 0 ? `$${cpk.toLocaleString("es-CL")}` : "—"} sub="CPK operativo" icon={<CircleGauge className="h-4 w-4 text-amber-500" />} color="amber" />
        <KpiCard label="Costo operativo" value={fmtClp(tco)} sub="acumulado" icon={<CircleDollarSign className="h-4 w-4 text-green-500" />} color="green" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b mb-4 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={cn("px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px",
              tab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {t.label}{t.count !== undefined ? ` (${t.count})` : ""}
          </button>
        ))}
      </div>

      {/* Resumen */}
      {tab === "resumen" && (
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Especificaciones */}
          <Card className="p-4 space-y-2">
            <h3 className="text-sm font-semibold mb-1">Especificaciones</h3>
            <Spec label="Tipo" value={vehicle.type} />
            <Spec label="Marca / Modelo" value={`${vehicle.brand} ${vehicle.model}`} />
            <Spec label="Año" value={String(vehicle.year)} />
            <Spec label="Capacidad" value={`${vehicle.capacityKg.toLocaleString("es-CL")} kg`} />
            <Spec label="Combustible" value={vehicle.fuelType} />
            {vehicle.tankCapacityL > 0 && <Spec label="Estanque" value={`${vehicle.tankCapacityL} L`} />}
            <Spec label="Sucursal" value={stats?.branchName ?? "—"} />
            <Spec label="Adquisición" value={`${new Date(vehicle.acquisitionDate).toLocaleDateString("es-CL")} · ${fmtClp(vehicle.acquisitionCost)}`} />
          </Card>

          {/* Conductor + operación */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Asignación y operación</h3>
            {stats?.driver ? (
              <button onClick={() => navigate(`/drivers/${stats.driver!.id}`)} className="flex items-center gap-2 w-full text-left hover:bg-muted rounded-md p-2 -m-2 transition-colors">
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center"><User className="h-4 w-4 text-primary" /></div>
                <div>
                  <p className="text-sm font-medium">{stats.driver.name}</p>
                  <p className="text-xs text-muted-foreground">Conductor principal · Lic. {stats.driver.license}</p>
                </div>
              </button>
            ) : <p className="text-sm text-muted-foreground">Sin conductor asignado</p>}
            <div className="pt-2 border-t space-y-1.5">
              <Spec label="Viajes activos" value={String(stats?.activeTrips ?? 0)} />
              <Spec label="Viajes completados" value={String(stats?.completedTrips ?? 0)} />
              <Spec label="Km recorridos (viajes)" value={fmtKm(stats?.totalTripKm ?? 0)} />
              <Spec label="Incidencias en viajes" value={String(stats?.tripIncidents ?? 0)} />
            </div>
          </Card>

          {/* Cumplimiento + mantenimiento */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Cumplimiento documental</h3>
            <DocRow label="Revisión técnica" expiry={vehicle.technicalReviewExpiry} status={compliance.technical.status} days={compliance.technical.daysUntil} />
            <DocRow label="Permiso de circulación" expiry={vehicle.circulationPermitExpiry} status={compliance.permit.status} days={compliance.permit.daysUntil} />
            <DocRow label="Seguro" expiry={vehicle.insuranceExpiry} status={compliance.insurance.status} days={compliance.insurance.daysUntil} />
            <div className="pt-2 border-t">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground">Próxima mantención</span>
                <span className={cn("text-xs font-semibold",
                  maint.urgency === "vencido" ? "text-red-600" : maint.urgency === "próximo" ? "text-amber-600" : "text-green-600")}>
                  {maint.urgency === "vencido" ? `Vencida ${fmtKm(-maint.kmUntil)}` : `En ${fmtKm(maint.kmUntil)}`}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Hito: {fmtKm(maint.nextServiceKm)} · cada {fmtKm(vehicle.serviceIntervalKm)}</p>
            </div>
          </Card>
        </div>
      )}

      {/* Viajes */}
      {tab === "viajes" && stats && (
        <SimpleTable
          head={["Código", "Conductor", "Planificado", "Km", "Progreso", "Estado"]}
          empty="Sin viajes"
          rows={stats.trips.map((t) => ({ id: t.id, onClick: () => navigate(`/trips/${t.id}`), cells: [
            <span className="font-medium">{t.code}</span>,
            <span className="text-muted-foreground">{t.driverName}</span>,
            <span className="text-muted-foreground">{new Date(t.plannedAt).toLocaleDateString("es-CL")}</span>,
            <span className="tabular-nums">{t.distanceKm}</span>,
            <div className="flex items-center gap-2 min-w-28"><div className="flex-1 bg-muted rounded-full h-1.5"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${t.progress}%` }} /></div><span className="text-xs tabular-nums w-8 text-right">{t.progress}%</span></div>,
            <StatusBadge status={t.status} />,
          ]}))}
        />
      )}

      {/* Mantenimiento */}
      {tab === "mantenimiento" && stats && (
        <div>
          <Card className="p-3 mb-3 flex flex-wrap gap-6">
            <MiniStat label="Costo histórico" value={fmtClp(stats.maintenanceCostTotal)} />
            <MiniStat label="Último servicio" value={stats.lastService ? fmtKm(stats.lastService.odometerKm) : "—"} />
            <MiniStat label="Próximo hito" value={fmtKm(maint.nextServiceKm)} />
            <MiniStat label="Abiertos" value={String(stats.openMaintenance.length)} />
          </Card>
          <SimpleTable
            head={["Tipo", "Descripción", "Fecha", "Odómetro", "Costo", "Estado"]}
            empty="Sin registros"
            rows={[...stats.maintenance].sort((a, b) => b.odometerKm - a.odometerKm).map((m) => ({ id: m.id, cells: [
              <span className={cn("px-1.5 py-0.5 rounded text-xs font-medium", m.type === "correctivo" ? "bg-red-50 text-red-700 dark:bg-red-950/30" : "bg-blue-50 text-blue-700 dark:bg-blue-950/30")}>{m.type}</span>,
              <span>{m.description}</span>,
              <span className="text-muted-foreground">{new Date(m.date).toLocaleDateString("es-CL")}</span>,
              <span className="tabular-nums">{fmtKm(m.odometerKm)}</span>,
              <span className="tabular-nums">${m.cost.toLocaleString("es-CL")}</span>,
              <MaintBadge status={m.status} />,
            ]}))}
          />
        </div>
      )}

      {/* Combustible */}
      {tab === "combustible" && stats && (
        <div>
          <Card className="p-3 mb-3 flex flex-wrap gap-6">
            <MiniStat label="Rendimiento" value={efficiency !== null ? `${efficiency} km/L` : "—"} />
            <MiniStat label="Litros totales" value={`${stats.litersTotal.toLocaleString("es-CL")} L`} />
            <MiniStat label="Gasto combustible" value={fmtClp(stats.fuelCostTotal)} />
            <MiniStat label="Distancia analizada" value={fmtKm(stats.fuelDistanceKm)} />
          </Card>
          {stats.fuel.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">{vehicle.fuelType === "eléctrico" ? "Vehículo eléctrico — sin cargas de combustible" : "Sin cargas registradas"}</Card>
          ) : (
            <SimpleTable
              head={["Fecha", "Estación", "Litros", "$/Litro", "Total", "Odómetro"]}
              empty="Sin cargas"
              rows={[...stats.fuel].sort((a, b) => b.odometerKm - a.odometerKm).map((f) => ({ id: f.id, cells: [
                <span className="text-muted-foreground">{new Date(f.date).toLocaleDateString("es-CL")}</span>,
                <span>{f.station}</span>,
                <span className="tabular-nums">{f.liters} L</span>,
                <span className="tabular-nums">${f.costPerLiter.toLocaleString("es-CL")}</span>,
                <span className="tabular-nums font-medium">${f.total.toLocaleString("es-CL")}</span>,
                <span className="tabular-nums text-muted-foreground">{fmtKm(f.odometerKm)}</span>,
              ]}))}
            />
          )}
        </div>
      )}

      {/* Neumáticos */}
      {tab === "neumaticos" && stats && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.tires.length === 0 && <Card className="p-8 text-center text-sm text-muted-foreground col-span-full">Sin neumáticos registrados</Card>}
          {stats.tires.map((t) => {
            const tm = TIRE_META[t.status];
            const pct = Math.min(100, (t.treadMm / 10) * 100);
            return (
              <Card key={t.id} className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{t.position}</span>
                  <span className={cn("text-xs font-semibold", tm.text)}>{tm.label}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-1">{t.brand} · banda {t.treadMm} mm</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className={cn("h-2 rounded-full", tm.bar)} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">Instalado {new Date(t.installedAt).toLocaleDateString("es-CL")}</p>
              </Card>
            );
          })}
        </div>
      )}

      {/* Costos */}
      {tab === "costos" && stats && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5"><Activity className="h-4 w-4" /> Estructura de costo operativo</h3>
            <CostBar label="Combustible" value={stats.fuelCostTotal} total={tco} color="bg-violet-500" />
            <CostBar label="Mantenimiento" value={stats.maintenanceCostTotal} total={tco} color="bg-amber-400" />
            <CostBar label="Peajes" value={stats.tollCostTotal} total={tco} color="bg-blue-500" />
            <div className="mt-4 pt-3 border-t flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total operativo</span>
              <span className="text-xl font-bold">{fmtClp(tco)}</span>
            </div>
          </Card>
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><CircleDollarSign className="h-4 w-4" /> Indicadores económicos</h3>
            <Spec label="Costo por km (CPK)" value={cpk > 0 ? `$${cpk.toLocaleString("es-CL")} / km` : "—"} />
            <Spec label="Distancia analizada" value={fmtKm(stats.fuelDistanceKm)} />
            <Spec label="Rendimiento" value={efficiency !== null ? `${efficiency} km/L` : "—"} />
            <Spec label="Gasto combustible" value={fmtClp(stats.fuelCostTotal)} />
            <Spec label="Gasto mantenimiento" value={fmtClp(stats.maintenanceCostTotal)} />
            <Spec label="Gasto peajes" value={fmtClp(stats.tollCostTotal)} />
            <div className="pt-2 border-t">
              <Spec label="Valor de adquisición" value={fmtClp(vehicle.acquisitionCost)} />
              <Spec label="Antigüedad" value={`${2026 - vehicle.year} años`} />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon, color }: { label: string; value: string; sub?: string; icon: React.ReactNode; color?: "violet"|"amber"|"green" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-xl font-bold",
        color === "violet" && "text-violet-600",
        color === "amber" && "text-amber-500",
        color === "green" && "text-green-600",
      )}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}

function DocRow({ label, expiry, status, days }: { label: string; expiry: string; status: DocStatus; days: number }) {
  const dm = DOC_META[status];
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm">{label}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(expiry + "T00:00:00Z").toLocaleDateString("es-CL")}
          {status === "vencido" ? ` · hace ${-days} días` : status === "por_vencer" ? ` · en ${days} días` : ""}
        </p>
      </div>
      <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", dm.color, dm.bg)}>{dm.label}</span>
    </div>
  );
}

function MaintBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    completado: { label: "Completado", cls: "text-green-700 bg-green-50 dark:bg-green-950/30" },
    en_proceso: { label: "En proceso", cls: "text-amber-700 bg-amber-50 dark:bg-amber-950/30" },
    programado: { label: "Programado", cls: "text-blue-700 bg-blue-50 dark:bg-blue-950/30" },
  };
  const m = map[status] ?? { label: status, cls: "text-muted-foreground" };
  return <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", m.cls)}>{m.label}</span>;
}

function CostBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="mb-2.5">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{fmtClp(value)} ({Math.round(pct)}%)</span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5"><div className={cn("h-1.5 rounded-full", color)} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

interface RowDef { id: string; onClick?: () => void; cells: React.ReactNode[]; }
function SimpleTable({ head, rows, empty }: { head: string[]; rows: RowDef[]; empty: string }) {
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/30">
          <tr>{head.map((h, i) => <th key={h} className={cn("px-4 py-2.5 text-xs font-semibold text-muted-foreground", i >= 3 && i <= 4 ? "text-right" : "text-left")}>{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 && <tr><td colSpan={head.length} className="text-center py-8 text-muted-foreground text-xs">{empty}</td></tr>}
          {rows.map((r) => (
            <tr key={r.id} className={cn("transition-colors", r.onClick && "hover:bg-muted/50 cursor-pointer")} onClick={r.onClick}>
              {r.cells.map((c, i) => <td key={i} className={cn("px-4 py-3", i >= 3 && i <= 4 ? "text-right" : "")}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
