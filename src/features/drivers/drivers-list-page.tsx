import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Users, Truck, Clock, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useBranch } from "@/lib/branch-context";
import { useDrivers, useTrips, useCompany } from "@/lib/api/hooks";
import type { Driver, DriverStatus } from "@/mocks/types";
import {
  hoursServiceState, onTimeRate, safetyScore, driverScore, scoreLevel,
  documentStatus, SCORE_META, DRIVER_STATUS_META, FATIGUE_META, DOC_META,
  type DocStatus,
} from "./driver-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");
const DOC_RANK: Record<DocStatus, number> = { vigente: 0, por_vencer: 1, vencido: 2 };

export function DriversListPage() {
  const navigate = useNavigate();
  const { data: drivers = [], isLoading } = useDrivers();
  const { data: trips = [] } = useTrips();
  const { data: company } = useCompany();
  const branches = company?.branches ?? [];
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? id;
  const [status, setStatus] = useState<DriverStatus | "all">("all");
  const { branch, setBranch } = useBranch();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"score" | "fatigue" | "name">("score");

  const enriched = useMemo(() => {
    const byDriver = new Map<string, { completed: number; delayed: number; incidents: number }>();
    for (const t of trips) {
      const agg = byDriver.get(t.driverId) ?? { completed: 0, delayed: 0, incidents: 0 };
      if (t.status === "completado") agg.completed++;
      if (t.status === "retrasado") agg.delayed++;
      agg.incidents += t.incidentCount;
      byDriver.set(t.driverId, agg);
    }
    return drivers.map((d) => {
      const agg = byDriver.get(d.id) ?? { completed: 0, delayed: 0, incidents: 0 };
      const fatigue = hoursServiceState(d);
      const lic = documentStatus(d.licenseExpiry, NOW);
      const med = documentStatus(d.medicalExamExpiry, NOW);
      const complianceWorst = (DOC_RANK[lic.status] >= DOC_RANK[med.status] ? lic.status : med.status);
      const otif = onTimeRate({ completedTrips: agg.completed, delayedTrips: agg.delayed });
      const safety = safetyScore({ incidents: agg.incidents });
      const score = driverScore({ rating: d.rating, onTimeRate: otif, safetyScore: safety, complianceWorst, fatigue: fatigue.level });
      return { ...d, fatigue, complianceWorst, otif, score, level: scoreLevel(score) };
    });
  }, [drivers, trips]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = enriched.filter((d) =>
      (status === "all" || d.status === status) &&
      (branch === "all" || d.branchId === branch) &&
      (needle === "" || d.name.toLowerCase().includes(needle) || d.rut.toLowerCase().includes(needle)),
    );
    return [...list].sort((a, b) =>
      sort === "fatigue" ? b.fatigue.pct - a.fatigue.pct :
      sort === "name" ? a.name.localeCompare(b.name, "es") :
      a.score - b.score, // peor score primero
    );
  }, [enriched, status, branch, q, sort]);

  const pg = usePagination(filtered);

  const stats = useMemo(() => ({
    total: enriched.length,
    enRuta: enriched.filter((d) => d.status === "en_ruta").length,
    fatiga: enriched.filter((d) => d.fatigue.level === "excedido" || d.fatigue.level === "alerta").length,
    docs: enriched.filter((d) => d.complianceWorst === "vencido").length,
  }), [enriched]);

  return (
    <div>
      <PageHeader title="Conductores" subtitle={`Dotación de ${stats.total} conductores · jornada y desempeño`} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total" value={stats.total} icon={<Users className="h-4 w-4 text-primary" />} />
        <KpiCard label="En ruta" value={stats.enRuta} icon={<Truck className="h-4 w-4 text-blue-500" />} color="blue" />
        <KpiCard label="Jornada en riesgo" value={stats.fatiga} icon={<Clock className="h-4 w-4 text-amber-500" />} color={stats.fatiga > 0 ? "amber" : undefined} />
        <KpiCard label="Docs vencidos" value={stats.docs} icon={<ShieldAlert className="h-4 w-4 text-red-500" />} color={stats.docs > 0 ? "red" : undefined} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar nombre o RUT…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as DriverStatus | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="disponible">Disponible</SelectItem>
            <SelectItem value="en_ruta">En ruta</SelectItem>
            <SelectItem value="descanso">Descanso</SelectItem>
          </SelectContent>
        </Select>
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las sucursales</SelectItem>
            {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Por score</SelectItem>
            <SelectItem value="fatigue">Por jornada</SelectItem>
            <SelectItem value="name">Por nombre</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Conductor</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Sucursal</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Jornada (7d)</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Documentos</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>}
            {!isLoading && filtered.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground text-xs">Sin conductores</td></tr>}
            {pg.pageItems.map((d) => {
              const sm = DRIVER_STATUS_META[d.status];
              const scm = SCORE_META[d.level];
              const fm = FATIGUE_META[d.fatigue.level];
              const dm = DOC_META[d.complianceWorst];
              return (
                <tr key={d.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/drivers/${d.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{d.name}</p>
                    <p className="text-xs text-muted-foreground">{d.rut} · Lic. {d.license}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{branchName(d.branchId)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 min-w-32">
                      <div className="flex-1 bg-muted rounded-full h-1.5"><div className={cn("h-1.5 rounded-full", fm.bar)} style={{ width: `${Math.min(d.fatigue.pct, 100)}%` }} /></div>
                      <span className={cn("text-xs font-medium tabular-nums w-16 text-right", fm.color)}>{d.hoursLast7Days}/{d.weeklyHoursLimit}h</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", dm.color, dm.bg)}>{dm.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums", scm.color, scm.bg)}>{d.score}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="conductores" />
    </div>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color?: "blue"|"amber"|"red" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "blue" && "text-blue-600",
        color === "amber" && "text-amber-500",
        color === "red" && "text-red-600",
      )}>{value}</p>
    </Card>
  );
}
