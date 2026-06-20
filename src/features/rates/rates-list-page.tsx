import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Tag, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useRates } from "@/lib/api/hooks";
import type { RateCategory, RateValidity } from "@/mocks/types";
import {
  rateValidityStatus, priceRange,
  CATEGORY_META, VALIDITY_META,
  fmtClp, fmtKm,
} from "./rate-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function RatesListPage() {
  const navigate = useNavigate();
  const { data: rates = [], isLoading } = useRates();

  const [q, setQ] = useState("");
  const [vtype, setVtype] = useState("all");
  const [category, setCategory] = useState<RateCategory | "all">("all");
  const [validity, setValidity] = useState<RateValidity | "all">("all");
  const [sort, setSort] = useState<"code" | "pricePerKm" | "distanceKm" | "validTo">("code");

  const vtypes = useMemo(() => Array.from(new Set(rates.map((r) => r.vehicleType))).sort(), [rates]);

  const enriched = useMemo(() =>
    rates.map((r) => ({ ...r, validityStatus: rateValidityStatus(r, NOW) })),
  [rates]);

  const kpis = useMemo(() => {
    const active = enriched.filter((r) => r.active);
    const por_vencer = enriched.filter((r) => r.validityStatus === "por_vencer");
    const { avgPerKm } = priceRange(active);
    return { total: enriched.length, activas: active.length, por_vencer: por_vencer.length, avgPerKm };
  }, [enriched]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = enriched.filter((r) =>
      (vtype === "all" || r.vehicleType === vtype) &&
      (category === "all" || r.category === category) &&
      (validity === "all" || r.validityStatus === validity) &&
      (needle === "" || r.code.toLowerCase().includes(needle) ||
        `${r.origin} ${r.destination}`.toLowerCase().includes(needle)),
    );
    return [...list].sort((a, b) => {
      if (sort === "pricePerKm") return a.pricePerKm - b.pricePerKm;
      if (sort === "distanceKm") return a.distanceKm - b.distanceKm;
      if (sort === "validTo")    return a.validTo.localeCompare(b.validTo);
      return a.code.localeCompare(b.code);
    });
  }, [enriched, q, vtype, category, validity, sort]);

  const pg = usePagination(filtered);

  return (
    <div>
      <PageHeader title="Tarifas" subtitle={`${kpis.total} tarifas · fletes por ruta y tipo de vehículo`} />

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total tarifas"      value={kpis.total}     sub="en catálogo"       icon={<Tag className="h-4 w-4 text-primary" />} />
        <KpiCard label="Activas"            value={kpis.activas}   sub="con vigencia ok"   icon={<CheckCircle2 className="h-4 w-4 text-green-500" />} color="green" />
        <KpiCard label="Por vencer"         value={kpis.por_vencer} sub="próximos 30 días" icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} color={kpis.por_vencer > 0 ? "amber" : undefined} />
        <KpiCard label="Promedio $/km"      value={fmtClp(kpis.avgPerKm)} sub="tarifas activas"  icon={<TrendingUp className="h-4 w-4 text-blue-500" />} color="blue" isText />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar código o ruta…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={vtype} onValueChange={setVtype}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Tipo vehículo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {vtypes.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={(v) => setCategory(v as RateCategory | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Categoría" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            <SelectItem value="regional">Regional</SelectItem>
            <SelectItem value="nacional">Nacional</SelectItem>
            <SelectItem value="internacional">Internacional</SelectItem>
          </SelectContent>
        </Select>
        <Select value={validity} onValueChange={(v) => setValidity(v as RateValidity | "all")}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Vigencia" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las vigencias</SelectItem>
            <SelectItem value="vigente">Vigente</SelectItem>
            <SelectItem value="por_vencer">Por vencer</SelectItem>
            <SelectItem value="vencida">Vencida</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="code">Por código</SelectItem>
            <SelectItem value="pricePerKm">Por $/km</SelectItem>
            <SelectItem value="distanceKm">Por distancia</SelectItem>
            <SelectItem value="validTo">Por vencimiento</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código / Ruta</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Categoría</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tipo vehículo</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Distancia ref.</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">$/km</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tarifa base</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Recargos</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vigencia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Sin tarifas</td></tr>
            )}
            {pg.pageItems.map((r) => {
              const cm = CATEGORY_META[r.category];
              const vm = VALIDITY_META[r.validityStatus];
              return (
                <tr key={r.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/rates/${r.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{r.code}</p>
                    <p className="text-xs text-muted-foreground">{r.origin} → {r.destination}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", cm.color, cm.bg)}>{cm.label}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{r.vehicleType}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{fmtKm(r.distanceKm)}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(r.pricePerKm)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtClp(r.baseFee)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs text-muted-foreground">
                    Peaje {r.tollSurchargePercentage}% · Comb. {r.fuelSurchargePercentage}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", vm.color, vm.bg)}>{vm.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="tarifas" />
    </div>
  );
}

function KpiCard({
  label, value, sub, icon, color, isText,
}: {
  label: string; value: number | string; sub: string; icon: React.ReactNode;
  color?: "green" | "amber" | "blue"; isText?: boolean;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn(
        isText ? "text-xl" : "text-2xl", "font-bold",
        color === "green" && "text-green-600",
        color === "amber" && "text-amber-500",
        color === "blue"  && "text-blue-600",
      )}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
    </Card>
  );
}
