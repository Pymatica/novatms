import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, FileText, CheckCircle2, AlertTriangle, DollarSign } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useContracts } from "@/lib/api/hooks";
import type { ContractStatus } from "@/mocks/types";
import {
  contractValidityStatus, STATUS_META, PARTY_TYPE_META,
  fmtClp, fmtClpShort,
} from "./contract-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function ContractsListPage() {
  const navigate = useNavigate();
  const { data: contracts = [], isLoading } = useContracts();

  const [q, setQ] = useState("");
  const [partyType, setPartyType] = useState<"cliente" | "transportista" | "all">("all");
  const [status, setStatus] = useState<ContractStatus | "all">("all");
  const [sort, setSort] = useState<"code" | "valor" | "vencimiento" | "otif">("vencimiento");

  const enriched = useMemo(() =>
    contracts.map((c) => ({ ...c, computedStatus: contractValidityStatus(c, NOW) })),
  [contracts]);

  const kpis = useMemo(() => {
    const vigentes   = enriched.filter((c) => c.computedStatus === "vigente").length;
    const porVencer  = enriched.filter((c) => c.computedStatus === "por_vencer").length;
    const vencidos   = enriched.filter((c) => c.computedStatus === "vencido").length;
    const totalValor = enriched.reduce((s, c) => s + c.annualValue, 0);
    return { total: enriched.length, vigentes, porVencer, vencidos, totalValor };
  }, [enriched]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = enriched.filter((c) =>
      (partyType === "all" || c.partyType === partyType) &&
      (status === "all" || c.computedStatus === status) &&
      (needle === "" ||
        c.code.toLowerCase().includes(needle) ||
        c.partyName.toLowerCase().includes(needle) ||
        c.contactName.toLowerCase().includes(needle)),
    );
    return [...list].sort((a, b) => {
      if (sort === "valor") return b.annualValue - a.annualValue;
      if (sort === "vencimiento") return a.endDate.localeCompare(b.endDate);
      if (sort === "otif") return a.slaOtifTarget - b.slaOtifTarget;
      return a.code.localeCompare(b.code);
    });
  }, [enriched, q, partyType, status, sort]);

  const pg = usePagination(filtered);

  return (
    <div>
      <PageHeader title="Contratos" subtitle={`${kpis.total} contratos · acuerdos comerciales con clientes y transportistas`} />

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total"       value={kpis.total}     icon={<FileText className="h-4 w-4 text-primary" />} />
        <KpiCard label="Vigentes"    value={kpis.vigentes}  icon={<CheckCircle2 className="h-4 w-4 text-green-500" />} color="green" />
        <KpiCard label="Por vencer"  value={kpis.porVencer} icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} color={kpis.porVencer > 0 ? "amber" : undefined} />
        <KpiCard label="Valor anual" value={fmtClpShort(kpis.totalValor)} icon={<DollarSign className="h-4 w-4 text-blue-500" />} color="blue" isText />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar código, empresa o contacto…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={partyType} onValueChange={(v) => setPartyType(v as typeof partyType)}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            <SelectItem value="cliente">Clientes</SelectItem>
            <SelectItem value="transportista">Transportistas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => setStatus(v as ContractStatus | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="vigente">Vigente</SelectItem>
            <SelectItem value="por_vencer">Por vencer</SelectItem>
            <SelectItem value="vencido">Vencido</SelectItem>
            <SelectItem value="borrador">Borrador</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="vencimiento">Por vencimiento</SelectItem>
            <SelectItem value="valor">Por valor (mayor)</SelectItem>
            <SelectItem value="otif">Por SLA OTIF</SelectItem>
            <SelectItem value="code">Por código</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Contraparte</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tipo</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Contacto</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Período</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">SLA OTIF</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Valor anual</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Sin contratos</td></tr>
            )}
            {pg.pageItems.map((c) => {
              const sm  = STATUS_META[c.computedStatus];
              const ptm = PARTY_TYPE_META[c.partyType];
              return (
                <tr key={c.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/contracts/${c.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{c.code}</p>
                    <p className="text-xs text-muted-foreground">{c.rateIds.length} tarifa{c.rateIds.length !== 1 ? "s" : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.partyName}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium capitalize", ptm.color, ptm.bg)}>{ptm.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm">{c.contactName}</p>
                    <p className="text-xs text-muted-foreground">{c.contactEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {c.startDate}<br />{c.endDate}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-semibold tabular-nums">{c.slaOtifTarget}%</span>
                    <p className="text-xs text-muted-foreground">target</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(c.annualValue)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("flex items-center gap-1.5 w-fit mx-auto px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", sm.dot)} />{sm.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="contratos" />
    </div>
  );
}

function KpiCard({
  label, value, icon, color, isText,
}: {
  label: string; value: number | string; icon: React.ReactNode;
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
    </Card>
  );
}
