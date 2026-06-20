import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Star, Truck, TrendingUp, AlertTriangle, CheckCircle2, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useCarriers } from "@/lib/api/hooks";
import type { CarrierStatus } from "@/mocks/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<CarrierStatus, { label: string; color: string; bg: string; dot: string }> = {
  activo:         { label: "Activo",       color: "text-green-700", bg: "bg-green-50 dark:bg-green-950/30",    dot: "bg-green-500" },
  suspendido:     { label: "Suspendido",   color: "text-red-700",   bg: "bg-red-50 dark:bg-red-950/30",        dot: "bg-red-500"   },
  "en_evaluación":{ label: "Evaluación",   color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/30",    dot: "bg-amber-400" },
};

function StarRating({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} className={cn("h-3 w-3", s <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />
      ))}
      <span className="ml-1 text-xs font-semibold tabular-nums">{value.toFixed(1)}</span>
    </span>
  );
}

export function CarriersListPage() {
  const navigate = useNavigate();
  const { data: carriers = [], isLoading } = useCarriers();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<CarrierStatus | "all">("all");
  const [sort, setSort] = useState<"rating" | "otif" | "name" | "vehicles">("rating");

  const filtered = useMemo(() => {
    let list = carriers;
    if (statusFilter !== "all") list = list.filter((c) => c.status === statusFilter);
    if (q.trim()) {
      const n = q.trim().toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(n) || c.city.toLowerCase().includes(n) || c.specialties.some((s) => s.includes(n)));
    }
    return [...list].sort((a, b) =>
      sort === "rating" ? b.rating - a.rating :
      sort === "otif" ? b.otif - a.otif :
      sort === "vehicles" ? b.vehicles - a.vehicles :
      a.name.localeCompare(b.name, "es"),
    );
  }, [carriers, q, statusFilter, sort]);

  const pg = usePagination(filtered);

  const totals = useMemo(() => ({
    total: carriers.length,
    activos: carriers.filter((c) => c.status === "activo").length,
    avgOtif: carriers.length ? Math.round(carriers.reduce((s, c) => s + c.otif, 0) / carriers.length) : 0,
    totalFlota: carriers.reduce((s, c) => s + c.vehicles, 0),
  }), [carriers]);

  return (
    <div>
      <PageHeader title="Transportistas" subtitle={`Red de ${totals.total} transportistas externos`} />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total" value={String(totals.total)} icon={<Truck className="h-4 w-4 text-primary" />} />
        <KpiCard label="Activos" value={String(totals.activos)} icon={<CheckCircle2 className="h-4 w-4 text-green-500" />} color="green" />
        <KpiCard label="OTIF promedio" value={`${totals.avgOtif}%`} icon={<TrendingUp className="h-4 w-4 text-violet-500" />} color="violet" />
        <KpiCard label="Flota total" value={`${totals.totalFlota} veh.`} icon={<Truck className="h-4 w-4 text-blue-500" />} color="blue" />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar nombre, ciudad, especialidad…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as CarrierStatus | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="activo">Activo</SelectItem>
            <SelectItem value="en_evaluación">En evaluación</SelectItem>
            <SelectItem value="suspendido">Suspendido</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Ordenar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="rating">Por rating</SelectItem>
            <SelectItem value="otif">Por OTIF</SelectItem>
            <SelectItem value="vehicles">Por flota</SelectItem>
            <SelectItem value="name">Por nombre</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Transportista</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ciudad</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Especialidades</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Zonas</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Flota</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">OTIF</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>}
            {!isLoading && filtered.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Sin transportistas</td></tr>}
            {pg.pageItems.map((c) => {
              const sm = STATUS_META[c.status];
              return (
                <tr key={c.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/carriers/${c.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.rut}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />
                      {sm.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.city}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.specialties.map((s) => (
                        <span key={s} className="px-1.5 py-0.5 bg-muted text-xs rounded">{s}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{c.zones.join(" · ")}</td>
                  <td className="px-4 py-3 text-right font-medium">{c.vehicles}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("text-xs font-semibold", c.otif >= 90 ? "text-green-600" : c.otif >= 80 ? "text-amber-500" : "text-red-600")}>
                      {c.otif}%
                    </span>
                  </td>
                  <td className="px-4 py-3"><StarRating value={c.rating} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="transportistas" />
    </div>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: string; icon: React.ReactNode; color?: "green"|"violet"|"blue" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "green" && "text-green-600",
        color === "violet" && "text-violet-600",
        color === "blue" && "text-blue-600",
      )}>{value}</p>
    </Card>
  );
}
