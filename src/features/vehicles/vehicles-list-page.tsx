import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Truck, CheckCircle2, Wrench, AlertTriangle, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useBranch } from "@/lib/branch-context";
import { useVehicles, useTires, useCompany } from "@/lib/api/hooks";
import type { Vehicle, VehicleStatus, TireStatus as TireStatusT } from "@/mocks/types";
import {
  maintenanceState, complianceState, worstTireStatus, healthScore, healthLevel,
  HEALTH_META, STATUS_META, DOC_META, fmtKm,
} from "./vehicle-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");
export function VehiclesListPage() {
  const navigate = useNavigate();
  const { data: vehicles = [], isLoading } = useVehicles();
  const { data: company } = useCompany();
  const branches = company?.branches ?? [];
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? id;
  const { data: tires = [] } = useTires();
  const [status, setStatus] = useState<VehicleStatus | "all">("all");
  const { branch, setBranch } = useBranch();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"health" | "odometer" | "plate" | "service">("health");

  const enriched = useMemo(() => {
    const tiresByVehicle = new Map<string, TireStatusT[]>();
    for (const t of tires) {
      const arr = tiresByVehicle.get(t.vehicleId) ?? [];
      arr.push(t.status);
      tiresByVehicle.set(t.vehicleId, arr);
    }
    return vehicles.map((v) => {
      const maint = maintenanceState(v);
      const compliance = complianceState(v, NOW);
      const tire = worstTireStatus((tiresByVehicle.get(v.id) ?? []).map((s) => ({ status: s })));
      const score = healthScore({ maintenance: maint.urgency, compliance, tire, inWorkshop: v.status === "mantenimiento" });
      return { ...v, maint, compliance, tire, score, level: healthLevel(score) };
    });
  }, [vehicles, tires]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = enriched.filter((v) =>
      (status === "all" || v.status === status) &&
      (branch === "all" || v.branchId === branch) &&
      (needle === "" || v.plate.toLowerCase().includes(needle) || v.brand.toLowerCase().includes(needle) || v.model.toLowerCase().includes(needle)),
    );
    return [...list].sort((a, b) =>
      sort === "odometer" ? b.odometerKm - a.odometerKm :
      sort === "service"  ? a.maint.kmUntil - b.maint.kmUntil :
      sort === "plate"    ? a.plate.localeCompare(b.plate) :
      a.score - b.score,  // health: peor salud primero
    );
  }, [enriched, status, branch, q, sort]);

  const pg = usePagination(filtered);

  const stats = useMemo(() => ({
    total: enriched.length,
    disponible: enriched.filter((v) => v.status === "disponible").length,
    en_ruta: enriched.filter((v) => v.status === "en_ruta").length,
    mantenimiento: enriched.filter((v) => v.status === "mantenimiento").length,
    serviceDue: enriched.filter((v) => v.maint.urgency === "vencido").length,
    docsExpired: enriched.filter((v) => v.compliance.overall === "vencido").length,
  }), [enriched]);

  return (
    <div>
      <PageHeader title="Vehículos / Flota" subtitle={`${stats.total} activos · gestión integral del ciclo de vida`} />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        <KpiCard label="Total" value={stats.total} icon={<Truck className="h-4 w-4 text-primary" />} />
        <KpiCard label="Disponibles" value={stats.disponible} icon={<CheckCircle2 className="h-4 w-4 text-green-500" />} color="green" />
        <KpiCard label="En ruta" value={stats.en_ruta} icon={<Truck className="h-4 w-4 text-blue-500" />} color="blue" />
        <KpiCard label="En taller" value={stats.mantenimiento} icon={<Wrench className="h-4 w-4 text-amber-500" />} color="amber" />
        <KpiCard label="Servicio vencido" value={stats.serviceDue} icon={<AlertTriangle className="h-4 w-4 text-red-500" />} color={stats.serviceDue > 0 ? "red" : undefined} />
        <KpiCard label="Docs vencidos" value={stats.docsExpired} icon={<ShieldAlert className="h-4 w-4 text-red-500" />} color={stats.docsExpired > 0 ? "red" : undefined} />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar patente, marca, modelo…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as VehicleStatus | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="disponible">Disponible</SelectItem>
            <SelectItem value="en_ruta">En ruta</SelectItem>
            <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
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
            <SelectItem value="health">Por salud</SelectItem>
            <SelectItem value="service">Por próximo servicio</SelectItem>
            <SelectItem value="odometer">Por odómetro</SelectItem>
            <SelectItem value="plate">Por patente</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vehículo</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Sucursal</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Odómetro</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Próximo servicio</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Documentos</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Salud</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>}
            {!isLoading && filtered.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Sin vehículos</td></tr>}
            {pg.pageItems.map((v) => {
              const sm = STATUS_META[v.status];
              const hm = HEALTH_META[v.level];
              const dm = DOC_META[v.compliance.overall];
              return (
                <tr key={v.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/vehicles/${v.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{v.plate}</p>
                    <p className="text-xs text-muted-foreground">{v.brand} {v.model} · {v.year}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{branchName(v.branchId)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtKm(v.odometerKm)}</td>
                  <td className="px-4 py-3">
                    {v.maint.urgency === "vencido"
                      ? <span className="text-red-600 font-semibold text-xs">Vencido {fmtKm(-v.maint.kmUntil)}</span>
                      : v.maint.urgency === "próximo"
                        ? <span className="text-amber-600 font-medium text-xs">En {fmtKm(v.maint.kmUntil)}</span>
                        : <span className="text-muted-foreground text-xs">En {fmtKm(v.maint.kmUntil)}</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", dm.color, dm.bg)}>{dm.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums", hm.color, hm.bg)}>{v.score}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="vehículos" />
    </div>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color?: "green"|"blue"|"amber"|"red" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "green" && "text-green-600",
        color === "blue" && "text-blue-600",
        color === "amber" && "text-amber-500",
        color === "red" && "text-red-600",
      )}>{value}</p>
    </Card>
  );
}
