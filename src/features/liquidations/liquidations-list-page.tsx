import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileCheck, Clock, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, XCircle, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useLiquidations, useTrips } from "@/lib/api/hooks";
import {
  avgVariancePct, avgMarginPct, pendingApprovalCount,
  varianceLevel, totalRevenue, totalRealCost,
  LIQUIDATION_STATUS_META, VARIANCE_META, MARGIN_META, marginLevel,
  fmtClp, fmtClpFull, fmtPct,
} from "./liquidation-metrics";
import type { LiquidationStatus } from "@/mocks/types";
import { cn } from "@/lib/utils";

const ALL = "todos";

export function LiquidationsListPage() {
  const { data: liquidations = [] } = useLiquidations();
  const { data: trips = [] } = useTrips();

  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [q, setQ] = useState("");

  const tripMap = useMemo(() => new Map(trips.map((t) => [t.id, t])), [trips]);

  const filtered = useMemo(() => {
    return liquidations.filter((l) => {
      if (statusFilter !== ALL && l.status !== statusFilter) return false;
      if (q) {
        const trip = tripMap.get(l.tripId);
        const lq = q.toLowerCase();
        return (
          l.id.toLowerCase().includes(lq) ||
          trip?.code.toLowerCase().includes(lq) ||
          trip?.vehiclePlate.toLowerCase().includes(lq) ||
          trip?.driverName.toLowerCase().includes(lq)
        );
      }
      return true;
    });
  }, [liquidations, statusFilter, q, tripMap]);

  const pg = usePagination(filtered);

  // KPIs
  const avgVar = avgVariancePct(liquidations);
  const avgMar = avgMarginPct(liquidations);
  const pending = pendingApprovalCount(liquidations);
  const rejected = liquidations.filter((l) => l.status === "rechazada").length;
  const revenue = totalRevenue(liquidations);
  const cost = totalRealCost(liquidations);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Liquidaciones de Viaje"
        subtitle="Control de costos reales, varianza y margen por viaje"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Varianza promedio"
          value={fmtPct(avgVar)}
          sub={VARIANCE_META[varianceLevel(avgVar)].label}
          valueClass={VARIANCE_META[varianceLevel(avgVar)].color}
        />
        <KpiCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Margen promedio"
          value={`${avgMar.toFixed(1)}%`}
          sub={MARGIN_META[marginLevel(avgMar)].label}
          valueClass={MARGIN_META[marginLevel(avgMar)].color}
        />
        <KpiCard
          icon={<Clock className="h-4 w-4" />}
          label="Pendientes aprobación"
          value={String(pending)}
          sub="enviadas"
          valueClass={pending > 0 ? "text-blue-600" : "text-foreground"}
        />
        <KpiCard
          icon={<FileCheck className="h-4 w-4" />}
          label="Resultado global"
          value={fmtClp(revenue - cost)}
          sub={`Rev ${fmtClp(revenue)} · Costo ${fmtClp(cost)}`}
          valueClass={(revenue - cost) >= 0 ? "text-green-600" : "text-red-600"}
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder="Buscar por código de viaje, vehículo o conductor…" className="pl-8 h-9 text-sm" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44 h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los estados</SelectItem>
            <SelectItem value="borrador">Borrador</SelectItem>
            <SelectItem value="enviada">Enviada</SelectItem>
            <SelectItem value="aprobada">Aprobada</SelectItem>
            <SelectItem value="rechazada">Rechazada</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground self-center">{filtered.length} de {liquidations.length}</span>
      </div>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b">
              <tr>
                {["Viaje", "Estado", "Planificado", "Real", "Varianza", "Ingresos", "Margen", ""].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-10 text-sm text-muted-foreground">Sin liquidaciones</td></tr>
              )}
              {pg.pageItems.map((l) => {
                const trip = tripMap.get(l.tripId);
                const sm = LIQUIDATION_STATUS_META[l.status];
                const vm = VARIANCE_META[varianceLevel(l.variancePct)];
                const mm = MARGIN_META[marginLevel(l.marginPct)];
                return (
                  <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/trips/${l.tripId}`} className="font-semibold text-primary hover:underline">
                        {trip?.code ?? l.tripId}
                      </Link>
                      <p className="text-xs text-muted-foreground">{trip?.vehiclePlate} · {trip?.driverName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip label={sm.label} color={sm.color} bg={sm.bg} icon={
                        l.status === "aprobada"  ? <CheckCircle className="h-3 w-3" /> :
                        l.status === "rechazada" ? <XCircle className="h-3 w-3" /> :
                        l.status === "enviada"   ? <Clock className="h-3 w-3" /> : null
                      } />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-sm">{fmtClpFull(l.plannedCost)}</td>
                    <td className="px-4 py-3 tabular-nums text-sm font-medium">{fmtClpFull(l.realCost)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-sm font-semibold tabular-nums", vm.color)}>
                        {fmtPct(l.variancePct)}
                      </span>
                      <p className={cn("text-[10px]", vm.color)}>{vm.label}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-sm">{fmtClpFull(l.revenue)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-sm font-semibold tabular-nums", mm.color)}>
                        {l.marginPct.toFixed(1)}%
                      </span>
                      {l.marginPct < 0 && <AlertTriangle className="inline h-3 w-3 text-red-500 ml-1" />}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/trips/${l.tripId}`} className="text-xs text-primary hover:underline whitespace-nowrap">
                        Ver viaje →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="liquidaciones" />

      {/* Alertas rápidas */}
      {rejected > 0 && (
        <Card className="p-3 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-center gap-2 text-sm text-red-700 dark:text-red-400">
          <XCircle className="h-4 w-4 shrink-0" />
          <span><strong>{rejected}</strong> liquidación{rejected > 1 ? "es" : ""} rechazada{rejected > 1 ? "s" : ""} — requiere corrección y reenvío</span>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ icon, label, value, sub, valueClass }: {
  icon: React.ReactNode; label: string; value: string; sub?: string; valueClass?: string;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">{icon}{label}</div>
      <p className={cn("text-2xl font-bold tabular-nums", valueClass)}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function StatusChip({ label, color, bg, icon }: { label: string; color: string; bg: string; icon?: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full", color, bg)}>
      {icon}{label}
    </span>
  );
}
