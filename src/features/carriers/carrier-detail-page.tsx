import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Star, Phone, Mail, MapPin, Calendar, Truck, TrendingUp, AlertTriangle, CheckCircle2, Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCarrier, useCarrierStats } from "@/lib/api/hooks";
import type { CarrierStatus, Trip } from "@/mocks/types";
import { cn } from "@/lib/utils";

type Tab = "resumen" | "viajes" | "contratos";

const STATUS_META: Record<CarrierStatus, { label: string; color: string; bg: string; dot: string }> = {
  activo:          { label: "Activo",      color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30",  dot: "bg-green-500" },
  suspendido:      { label: "Suspendido",  color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/30",      dot: "bg-red-500"   },
  "en_evaluación": { label: "Evaluación",  color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30",  dot: "bg-amber-400" },
};

const CONTRACT_STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  vigente:    { label: "Vigente",     cls: "text-green-700 bg-green-50 dark:bg-green-950/30" },
  por_vencer: { label: "Por vencer",  cls: "text-amber-700 bg-amber-50 dark:bg-amber-950/30" },
  vencido:    { label: "Vencido",     cls: "text-red-700 bg-red-50 dark:bg-red-950/30" },
  borrador:   { label: "Borrador",    cls: "text-muted-foreground bg-muted" },
};

function StarRating({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} className={cn("h-4 w-4", s <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />
      ))}
      <span className="ml-1.5 text-lg font-bold tabular-nums">{value.toFixed(1)}</span>
      <span className="text-xs text-muted-foreground ml-0.5">/ 5</span>
    </span>
  );
}

function fmtClp(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
}

export function CarrierDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("resumen");
  const { data: carrier, isLoading } = useCarrier(id);
  const { data: stats } = useCarrierStats(id);

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!carrier) return <p className="text-muted-foreground p-4">Transportista no encontrado.</p>;

  const sm = STATUS_META[carrier.status];
  const otifColor = carrier.otif >= 90 ? "text-green-600" : carrier.otif >= 80 ? "text-amber-500" : "text-red-600";
  const onTimeRate = stats && stats.totalTrips > 0
    ? Math.round(((stats.totalTrips - stats.delayedTrips) / stats.totalTrips) * 100)
    : carrier.otif;

  return (
    <div>
      <button onClick={() => navigate("/carriers")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Transportistas
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{carrier.name}</h1>
            <span className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />
              {sm.label}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            RUT {carrier.rut} · Socio desde {new Date(carrier.since).toLocaleDateString("es-CL", { year: "numeric", month: "long" })}
          </p>
        </div>
        {carrier.status === "activo" && (
          <Link to="/planning">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-muted transition-colors">
              <Package className="h-4 w-4" /> Asignar viaje
            </button>
          </Link>
        )}
      </div>

      {/* Rating grande */}
      <div className="mb-5">
        <StarRating value={carrier.rating} />
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total viajes" value={stats ? String(stats.totalTrips) : "—"} sub={stats ? `${stats.activeTrips} activos` : ""} icon={<Truck className="h-4 w-4 text-blue-500" />} color="blue" />
        <KpiCard label="OTIF declarado" value={`${carrier.otif}%`} icon={<TrendingUp className="h-4 w-4 text-violet-500" />} color="violet" />
        <KpiCard label="Puntualidad real" value={`${onTimeRate}%`} icon={<CheckCircle2 className="h-4 w-4 text-green-500" />} color={onTimeRate >= 85 ? "green" : "amber"} />
        <KpiCard label="Incidencias" value={stats ? String(stats.totalIncidents) : "—"} icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} color={stats && stats.totalIncidents > 3 ? "red" : undefined} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b mb-4">
        {(["resumen", "viajes", "contratos"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px",
              tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {t === "viajes" && stats ? ` (${stats.totalTrips})` : ""}
            {t === "contratos" && stats ? ` (${stats.contracts.length})` : ""}
          </button>
        ))}
      </div>

      {/* Tab: Resumen */}
      {tab === "resumen" && (
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Contacto */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Datos de contacto</h3>
            <InfoRow icon={<Truck className="h-3.5 w-3.5" />} label={carrier.contact} />
            <InfoRow icon={<Mail className="h-3.5 w-3.5" />} label={carrier.email} href={`mailto:${carrier.email}`} />
            <InfoRow icon={<Phone className="h-3.5 w-3.5" />} label={carrier.phone} href={`tel:${carrier.phone}`} />
            <InfoRow icon={<MapPin className="h-3.5 w-3.5" />} label={carrier.city} />
            <InfoRow icon={<Calendar className="h-3.5 w-3.5" />} label={`Desde ${new Date(carrier.since).toLocaleDateString("es-CL")}`} />
          </Card>

          {/* Operación */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Capacidad operativa</h3>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Flota propia</span>
              <span className="font-medium">{carrier.vehicles} vehículos</span>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">Especialidades</p>
              <div className="flex flex-wrap gap-1">
                {carrier.specialties.map((s) => (
                  <span key={s} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-medium">{s}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">Zonas de operación</p>
              <div className="flex flex-wrap gap-1">
                {carrier.zones.map((z) => (
                  <span key={z} className="px-2 py-0.5 bg-muted text-xs rounded">{z}</span>
                ))}
              </div>
            </div>
          </Card>

          {/* Performance */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Performance</h3>
            <PerfBar label="OTIF declarado" value={carrier.otif} color={carrier.otif >= 90 ? "bg-green-500" : carrier.otif >= 80 ? "bg-amber-400" : "bg-red-500"} />
            {stats && (
              <>
                <PerfBar label="Puntualidad real" value={onTimeRate} color={onTimeRate >= 85 ? "bg-green-500" : onTimeRate >= 70 ? "bg-amber-400" : "bg-red-500"} />
                <div className="pt-2 border-t space-y-1.5">
                  <InfoSpec label="Viajes completados" value={String(stats.completedTrips)} />
                  <InfoSpec label="Viajes retrasados" value={String(stats.delayedTrips)} />
                  <InfoSpec label="Incidencias totales" value={String(stats.totalIncidents)} />
                  {stats.contracts.length > 0 && <InfoSpec label="Valor contratos" value={fmtClp(stats.contractValue)} />}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* Tab: Viajes */}
      {tab === "viajes" && stats && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Conductor</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vehículo</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Planificado</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Km</th>
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Progreso</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.trips.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Sin viajes</td></tr>}
              {(stats.trips as Trip[]).map((t) => (
                <tr key={t.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/trips/${t.id}`)}>
                  <td className="px-4 py-3 font-medium">{t.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.driverName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.vehiclePlate}</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(t.plannedAt).toLocaleDateString("es-CL")}</td>
                  <td className="px-4 py-3 text-right">{t.distanceKm}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-full h-1.5 min-w-12">
                        <div className="h-1.5 rounded-full bg-primary" style={{ width: `${t.progress}%` }} />
                      </div>
                      <span className="text-xs tabular-nums w-8 text-right">{t.progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Tab: Contratos */}
      {tab === "contratos" && stats && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Inicio</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vencimiento</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Valor anual</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.contracts.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-muted-foreground text-xs">Sin contratos</td></tr>}
              {stats.contracts.map((ct) => {
                const csm = CONTRACT_STATUS_LABEL[ct.status] ?? { label: ct.status, cls: "text-muted-foreground" };
                return (
                  <tr key={ct.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/contracts/${ct.id}`)}>
                    <td className="px-4 py-3 font-medium">{ct.code}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(ct.startDate).toLocaleDateString("es-CL")}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(ct.endDate).toLocaleDateString("es-CL")}</td>
                    <td className="px-4 py-3 text-right font-medium">{fmtClp(ct.annualValue)}</td>
                    <td className="px-4 py-3"><span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", csm.cls)}>{csm.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {stats.contracts.length > 0 && (
            <div className="px-4 py-3 border-t bg-muted/20 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">{stats.contracts.length} contrato{stats.contracts.length > 1 ? "s" : ""}</span>
              <span className="text-sm font-semibold">Total: {fmtClp(stats.contractValue)}</span>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon, color }: { label: string; value: string; sub?: string; icon: React.ReactNode; color?: "blue"|"violet"|"green"|"amber"|"red" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "blue"   && "text-blue-600",
        color === "violet" && "text-violet-600",
        color === "green"  && "text-green-600",
        color === "amber"  && "text-amber-500",
        color === "red"    && "text-red-600",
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

function InfoSpec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function PerfBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}%</span>
      </div>
      <div className="w-full bg-muted rounded-full h-2">
        <div className={cn("h-2 rounded-full", color)} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
