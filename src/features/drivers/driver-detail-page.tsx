import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Phone, Mail, MapPin, Calendar, Star, IdCard, Stethoscope,
  Clock, Truck, AlertTriangle, ShieldCheck, Gauge, Activity,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useDriver, useDriverStats, useCompany } from "@/lib/api/hooks";
import {
  hoursServiceState, onTimeRate, safetyScore, driverScore, scoreLevel, documentStatus,
  SCORE_META, DRIVER_STATUS_META, FATIGUE_META, DOC_META, type DocStatus,
} from "./driver-metrics";
import { cn } from "@/lib/utils";

type Tab = "resumen" | "viajes" | "desempeno";
const NOW = new Date("2026-06-17T00:00:00Z");
const DOC_RANK: Record<DocStatus, number> = { vigente: 0, por_vencer: 1, vencido: 2 };
export function DriverDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("resumen");
  const { data: driver, isLoading } = useDriver(id);
  const { data: stats } = useDriverStats(id);
  const { data: company } = useCompany();
  const branchName = (bid: string) => (company?.branches ?? []).find((b) => b.id === bid)?.name ?? bid;

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!driver) return <p className="text-muted-foreground p-4">Conductor no encontrado.</p>;

  const fatigue = hoursServiceState(driver);
  const lic = documentStatus(driver.licenseExpiry, NOW);
  const med = documentStatus(driver.medicalExamExpiry, NOW);
  const complianceWorst = DOC_RANK[lic.status] >= DOC_RANK[med.status] ? lic.status : med.status;
  const otif = stats ? onTimeRate({ completedTrips: stats.completedTrips, delayedTrips: stats.delayedTrips }) : 0;
  const safety = stats ? safetyScore({ incidents: stats.incidents }) : 100;
  const score = driverScore({ rating: driver.rating, onTimeRate: otif, safetyScore: safety, complianceWorst, fatigue: fatigue.level });
  const level = scoreLevel(score);
  const scm = SCORE_META[level];
  const sm = DRIVER_STATUS_META[driver.status];
  const fm = FATIGUE_META[fatigue.level];

  const alerts: string[] = [];
  if (lic.status === "vencido") alerts.push("Licencia de conducir vencida");
  else if (lic.status === "por_vencer") alerts.push(`Licencia vence en ${lic.daysUntil} días`);
  if (med.status === "vencido") alerts.push("Examen psicosensotécnico vencido");
  else if (med.status === "por_vencer") alerts.push(`Examen médico vence en ${med.daysUntil} días`);
  if (fatigue.level === "excedido") alerts.push(`Jornada excedida: ${driver.hoursLast7Days}h en 7 días`);
  else if (fatigue.level === "alerta") alerts.push(`Jornada en alerta: ${fatigue.pct}% del tope semanal`);

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: "resumen", label: "Resumen" },
    { key: "viajes", label: "Viajes", count: stats?.trips.length },
    { key: "desempeno", label: "Desempeño" },
  ];

  return (
    <div>
      <button onClick={() => navigate("/drivers")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Conductores
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{driver.name}</h1>
            <span className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
            </span>
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", scm.color, scm.bg)}>Score {scm.label} · {score}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            RUT {driver.rut} · Licencia {driver.license} · En la empresa desde {new Date(driver.hireDate).toLocaleDateString("es-CL", { year: "numeric", month: "long" })}
          </p>
        </div>
        <a href={`tel:${driver.phone}`}>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-muted transition-colors">
            <Phone className="h-4 w-4" /> Llamar
          </button>
        </a>
      </div>

      {/* Alert banner */}
      {alerts.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">{alerts.length} alerta{alerts.length > 1 ? "s" : ""}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {alerts.map((a) => <span key={a} className="px-2 py-0.5 rounded bg-white dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900">{a}</span>)}
          </div>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Score conductor" value={String(score)} sub={scm.label} icon={<Star className="h-4 w-4 text-violet-500" />} color="violet" />
        <KpiCard label="Jornada (7d)" value={`${driver.hoursLast7Days}h`} sub={`${fatigue.remaining}h disponibles`} icon={<Clock className="h-4 w-4 text-amber-500" />} color={fatigue.level === "normal" ? undefined : fatigue.level === "alerta" ? "amber" : "red"} />
        <KpiCard label="Puntualidad" value={`${otif}%`} sub="OTIF" icon={<Gauge className="h-4 w-4 text-green-500" />} color="green" />
        <KpiCard label="Viajes" value={String(stats?.trips.length ?? 0)} sub={`${stats?.incidents ?? 0} incidencias`} icon={<Truck className="h-4 w-4 text-blue-500" />} color="blue" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b mb-4">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={cn("px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
              tab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t.label}{t.count !== undefined ? ` (${t.count})` : ""}
          </button>
        ))}
      </div>

      {/* Resumen */}
      {tab === "resumen" && (
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Datos personales */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Datos del conductor</h3>
            <InfoRow icon={<Mail className="h-3.5 w-3.5" />} label={driver.email} href={`mailto:${driver.email}`} />
            <InfoRow icon={<Phone className="h-3.5 w-3.5" />} label={driver.phone} href={`tel:${driver.phone}`} />
            <InfoRow icon={<MapPin className="h-3.5 w-3.5" />} label={branchName(driver.branchId)} />
            <InfoRow icon={<Calendar className="h-3.5 w-3.5" />} label={`Ingreso ${new Date(driver.hireDate).toLocaleDateString("es-CL")}`} />
            <div className="flex items-center gap-2 text-muted-foreground">
              <Star className="h-3.5 w-3.5" />
              <span className="text-sm">Evaluación interna <span className="font-semibold text-foreground">{driver.rating.toFixed(1)} / 5</span></span>
            </div>
          </Card>

          {/* Cumplimiento */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Cumplimiento</h3>
            <DocRow icon={<IdCard className="h-3.5 w-3.5" />} label={`Licencia ${driver.license}`} expiry={driver.licenseExpiry} status={lic.status} days={lic.daysUntil} />
            <DocRow icon={<Stethoscope className="h-3.5 w-3.5" />} label="Examen psicosensotécnico" expiry={driver.medicalExamExpiry} status={med.status} days={med.daysUntil} />
          </Card>

          {/* Jornada / fatiga */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Clock className="h-4 w-4" /> Jornada y fatiga</h3>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Horas últimos 7 días</span>
                <span className={cn("font-semibold", fm.color)}>{driver.hoursLast7Days} / {driver.weeklyHoursLimit}h</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2"><div className={cn("h-2 rounded-full", fm.bar)} style={{ width: `${Math.min(fatigue.pct, 100)}%` }} /></div>
              <div className="flex items-center justify-between mt-2">
                <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", fm.color, fm.bg)}>{fm.label}</span>
                <span className="text-xs text-muted-foreground">{fatigue.remaining}h disponibles</span>
              </div>
            </div>
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">Último descanso reglamentario</p>
              <p className="text-sm font-medium">{new Date(driver.lastRestAt).toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" })}</p>
            </div>
          </Card>

          {/* Vehículo asignado — cierre del ciclo flota↔conductor */}
          <Card className="p-4 lg:col-span-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-3"><Truck className="h-4 w-4" /> Vehículo asignado</h3>
            {stats?.assignedVehicle ? (
              <button onClick={() => navigate(`/vehicles/${stats.assignedVehicle!.id}`)} className="flex flex-wrap items-center gap-x-8 gap-y-2 w-full text-left hover:bg-muted rounded-md p-3 -m-1 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center"><Truck className="h-4 w-4 text-primary" /></div>
                  <div>
                    <p className="text-sm font-semibold">{stats.assignedVehicle.plate}</p>
                    <p className="text-xs text-muted-foreground">{stats.assignedVehicle.brand} {stats.assignedVehicle.model}</p>
                  </div>
                </div>
                <Mini label="Tipo" value={stats.assignedVehicle.type} />
                <Mini label="Capacidad" value={`${stats.assignedVehicle.capacityKg.toLocaleString("es-CL")} kg`} />
                <Mini label="Odómetro" value={`${stats.assignedVehicle.odometerKm.toLocaleString("es-CL")} km`} />
                <div className="ml-auto"><StatusBadge status={stats.assignedVehicle.status} /></div>
              </button>
            ) : <p className="text-sm text-muted-foreground">Sin vehículo asignado de forma permanente.</p>}
          </Card>
        </div>
      )}

      {/* Viajes */}
      {tab === "viajes" && stats && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vehículo</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Planificado</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Km</th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Progreso</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.trips.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground text-xs">Sin viajes</td></tr>}
              {stats.trips.map((t) => (
                <tr key={t.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/trips/${t.id}`)}>
                  <td className="px-4 py-3 font-medium">{t.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.vehiclePlate}</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(t.plannedAt).toLocaleDateString("es-CL")}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{t.distanceKm}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 min-w-28"><div className="flex-1 bg-muted rounded-full h-1.5"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${t.progress}%` }} /></div><span className="text-xs tabular-nums w-8 text-right">{t.progress}%</span></div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Desempeño */}
      {tab === "desempeno" && stats && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5"><Activity className="h-4 w-4" /> Composición del score</h3>
            <ScoreBar label="Evaluación interna (40%)" value={Math.round((driver.rating / 5) * 100)} color="bg-violet-500" />
            <ScoreBar label="Puntualidad / OTIF (30%)" value={otif} color="bg-green-500" />
            <ScoreBar label="Seguridad (30%)" value={safety} color="bg-blue-500" />
            <div className="mt-4 pt-3 border-t flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Score final</span>
              <span className={cn("text-xl font-bold", scm.color)}>{score} · {scm.label}</span>
            </div>
          </Card>
          <Card className="p-4 space-y-2">
            <h3 className="text-sm font-semibold mb-1">Indicadores operativos</h3>
            <Spec label="Viajes totales" value={String(stats.trips.length)} />
            <Spec label="Completados" value={String(stats.completedTrips)} />
            <Spec label="Activos" value={String(stats.activeTrips)} />
            <Spec label="Atrasados" value={String(stats.delayedTrips)} />
            <Spec label="Incidencias" value={String(stats.incidents)} />
            <Spec label="Km recorridos" value={`${stats.totalKm.toLocaleString("es-CL")} km`} />
            <div className="pt-2 border-t">
              <Spec label="Puntualidad (OTIF)" value={`${otif}%`} />
              <Spec label="Score de seguridad" value={`${safety}/100`} />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon, color }: { label: string; value: string; sub?: string; icon: React.ReactNode; color?: "violet"|"amber"|"green"|"blue"|"red" }) {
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
        color === "blue" && "text-blue-600",
        color === "red" && "text-red-600",
      )}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function InfoRow({ icon, label, href }: { icon: React.ReactNode; label: string; href?: string }) {
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      {icon}
      {href ? <a href={href} className="text-primary hover:underline text-sm">{label}</a> : <span className="text-sm">{label}</span>}
    </div>
  );
}

function DocRow({ icon, label, expiry, status, days }: { icon: React.ReactNode; label: string; expiry: string; status: DocStatus; days: number }) {
  const dm = DOC_META[status];
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">{icon}</span>
        <div>
          <p className="text-sm">{label}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(expiry + "T00:00:00Z").toLocaleDateString("es-CL")}
            {status === "vencido" ? ` · hace ${-days} días` : status === "por_vencer" ? ` · en ${days} días` : ""}
          </p>
        </div>
      </div>
      <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", dm.color, dm.bg)}>{dm.label}</span>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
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

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="mb-2.5">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5"><div className={cn("h-1.5 rounded-full", color)} style={{ width: `${value}%` }} /></div>
    </div>
  );
}
