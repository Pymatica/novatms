import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, FileText, DollarSign, AlertTriangle, Clock, TrendingDown } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useInvoices, useInvoiceOverview } from "@/lib/api/hooks";
import type { InvoiceStatus } from "@/mocks/types";
import {
  daysOverdue, daysUntilDue, agingBucket,
  STATUS_META, AGING_META,
  fmtClp, fmtClpShort, fmtDate,
} from "./invoice-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function InvoicesListPage() {
  const navigate = useNavigate();
  const { data: overview } = useInvoiceOverview();

  const [q, setQ] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "all">("all");
  const [sort, setSort] = useState<"dueDate" | "total" | "customer" | "code">("dueDate");

  const { data: invoices = [], isLoading } = useInvoices({
    status: status === "all" ? undefined : status,
    q: q || undefined,
  });

  const enriched = useMemo(() =>
    invoices.map((inv) => ({
      ...inv,
      overdueBy: daysOverdue(inv, NOW),
      daysLeft:  daysUntilDue(inv, NOW),
    })),
  [invoices]);

  const sorted = useMemo(() => {
    return [...enriched].sort((a, b) => {
      if (sort === "total")    return b.total - a.total;
      if (sort === "customer") return a.customerName.localeCompare(b.customerName, "es");
      if (sort === "code")     return a.code.localeCompare(b.code);
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [enriched, sort]);

  const pg = usePagination(sorted);

  return (
    <div>
      <PageHeader title="Facturación" subtitle="Facturas emitidas · cobro y seguimiento de cartera" />

      {/* KPIs */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          <KpiCard
            label="Total facturado"
            value={fmtClpShort(overview.totalAll)}
            sub={`${overview.counts.total} facturas`}
            icon={<FileText className="h-4 w-4 text-primary" />}
            isText
          />
          <KpiCard
            label="Cobrado"
            value={fmtClpShort(overview.totalPaid)}
            sub={`${overview.counts.paid} pagadas`}
            icon={<DollarSign className="h-4 w-4 text-green-500" />}
            color="green" isText
          />
          <KpiCard
            label="Por cobrar"
            value={fmtClpShort(overview.totalPending)}
            sub={`${overview.counts.pending} pendientes`}
            icon={<Clock className="h-4 w-4 text-blue-500" />}
            color="blue" isText
          />
          <KpiCard
            label="Vencido"
            value={fmtClpShort(overview.totalOverdue)}
            sub={`${overview.counts.overdue} facturas`}
            icon={<AlertTriangle className="h-4 w-4 text-red-500" />}
            color={overview.counts.overdue > 0 ? "red" : undefined} isText
          />
          <KpiCard
            label="DSO promedio"
            value={`${overview.dso}d`}
            sub="días hasta cobro"
            icon={<TrendingDown className="h-4 w-4 text-violet-500" />}
            color="violet" isText
          />
        </div>
      )}

      {/* Aging strip */}
      {overview && overview.aging.some((a) => a.count > 0) && (
        <div className="flex gap-2 mb-4 flex-wrap">
          <span className="text-xs text-muted-foreground self-center font-medium">Cartera vencida:</span>
          {overview.aging.filter((a) => a.count > 0).map((a) => {
            const meta = AGING_META[a.bucket as keyof typeof AGING_META];
            return (
              <span key={a.bucket} className={cn("px-2 py-1 rounded text-xs font-medium", meta.color, meta.bg)}>
                {a.bucket} — {a.count} factura{a.count !== 1 ? "s" : ""} · {fmtClpShort(a.amount)}
              </span>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar código o cliente…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as InvoiceStatus | "all")}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="borrador">Borrador</SelectItem>
            <SelectItem value="emitida">Emitida</SelectItem>
            <SelectItem value="enviada">Enviada</SelectItem>
            <SelectItem value="pagada">Pagada</SelectItem>
            <SelectItem value="vencida">Vencida</SelectItem>
            <SelectItem value="anulada">Anulada</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="dueDate">Por vencimiento</SelectItem>
            <SelectItem value="total">Por monto (mayor)</SelectItem>
            <SelectItem value="customer">Por cliente</SelectItem>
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
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Cliente</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Orden</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Emisión</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vencimiento</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Días</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Total</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>}
            {!isLoading && sorted.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground text-xs">Sin facturas</td></tr>}
            {pg.pageItems.map((inv) => {
              const sm = STATUS_META[inv.status];
              const isOverdue = inv.status === "vencida";
              const bucket = isOverdue ? agingBucket(inv.overdueBy) : null;
              const agMeta = bucket ? AGING_META[bucket] : null;

              return (
                <tr key={inv.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/invoices/${inv.id}`)}>
                  <td className="px-4 py-3 font-medium tabular-nums">{inv.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{inv.customerName}</p>
                    <p className="text-xs text-muted-foreground">Plazo {inv.paymentTermDays}d</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{inv.orderCode}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{fmtDate(inv.issuedAt)}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className={cn(isOverdue && "text-red-600 font-medium")}>{fmtDate(inv.dueDate)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {isOverdue && agMeta ? (
                      <span className={cn("px-1.5 py-0.5 rounded text-xs font-medium", agMeta.color, agMeta.bg)}>
                        +{inv.overdueBy}d
                      </span>
                    ) : (inv.status === "emitida" || inv.status === "enviada") ? (
                      <span className={cn("text-xs", inv.daysLeft <= 7 ? "text-amber-600 font-medium" : "text-muted-foreground")}>
                        {inv.daysLeft >= 0 ? `${inv.daysLeft}d restantes` : "vence hoy"}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {inv.paidAt ? `Pagado ${fmtDate(inv.paidAt)}` : "—"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(inv.total)}</td>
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
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="facturas" />
    </div>
  );
}

function KpiCard({
  label, value, sub, icon, color, isText,
}: {
  label: string; value: string; sub: string; icon: React.ReactNode;
  color?: "green" | "blue" | "red" | "violet"; isText?: boolean;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn(
        isText ? "text-lg" : "text-2xl", "font-bold leading-tight",
        color === "green"  && "text-green-600",
        color === "blue"   && "text-blue-600",
        color === "red"    && "text-red-600",
        color === "violet" && "text-violet-600",
      )}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
    </Card>
  );
}
