import { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Plus, Search, X, Building2, TrendingUp, AlertTriangle, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePagination, Pagination } from "@/components/shared/pagination";
import { useCustomers, useInvoices } from "@/lib/api/hooks";
import type { Customer, CustomerSegment } from "@/mocks/types";
import { customerHealthScore, healthLevel, HEALTH_META, SEGMENT_META, fmtClp } from "./customer-health";
import { cn } from "@/lib/utils";

type SegFilter = CustomerSegment | "all";

function useCustomerListData() {
  const { data: customers = [], isLoading } = useCustomers();
  const { data: invoices = [] } = useInvoices();
  return useMemo(() => ({
    isLoading,
    customers: customers.map((c) => {
      const cInvoices = invoices.filter((i) => i.customerId === c.id);
      const overdue = cInvoices.filter((i) => i.status === "vencida");
      const pending = cInvoices.filter((i) => i.status === "emitida" || i.status === "enviada");
      const revenue = cInvoices.reduce((s, i) => s + i.total, 0);
      const overdueAmount = overdue.reduce((s, i) => s + i.total, 0);
      const outstandingAmount = [...pending, ...overdue].reduce((s, i) => s + i.total, 0);
      const score = customerHealthScore({
        invoicesOverdue: overdue.length, overdueAmount, outstandingAmount,
        creditLimit: c.creditLimit, activeOrders: c.activeOrders, totalOrders: cInvoices.length,
      });
      return { ...c, revenue, overdueAmount, outstandingAmount, score, level: healthLevel(score) };
    }),
  }), [customers, invoices]);
}

export function CustomersListPage() {
  const navigate = useNavigate();
  const { customers, isLoading } = useCustomerListData();
  const [q, setQ] = useState("");
  const [segFilter, setSegFilter] = useState<SegFilter>("all");
  const [sort, setSort] = useState<"name" | "revenue" | "score">("score");

  const filtered = useMemo(() => {
    let list = customers;
    if (segFilter !== "all") list = list.filter((c) => c.segment === segFilter);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(needle) || c.rut.includes(needle) || c.city.toLowerCase().includes(needle));
    }
    return [...list].sort((a, b) =>
      sort === "revenue" ? b.revenue - a.revenue :
      sort === "score" ? a.score - b.score : // menor score = más riesgo, va primero
      a.name.localeCompare(b.name, "es"),
    );
  }, [customers, q, segFilter, sort]);

  const pg = usePagination(filtered);

  // Summary KPIs
  const totals = useMemo(() => ({
    total: customers.length,
    estrategicos: customers.filter((c) => c.segment === "estratégico").length,
    enAlerta: customers.filter((c) => c.level === "alerta" || c.level === "critico").length,
    revenueTotal: customers.reduce((s, c) => s + c.revenue, 0),
  }), [customers]);

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle={`Cartera de ${totals.total} clientes`}
        action={
          <Link to="/customers/new">
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Nuevo cliente</Button>
          </Link>
        }
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total clientes" value={String(totals.total)} icon={<Users className="h-4 w-4 text-primary" />} />
        <KpiCard label="Estratégicos" value={String(totals.estrategicos)} icon={<Building2 className="h-4 w-4 text-violet-500" />} color="violet" />
        <KpiCard label="En alerta" value={String(totals.enAlerta)} icon={<AlertTriangle className="h-4 w-4 text-amber-500" />} color={totals.enAlerta > 0 ? "amber" : undefined} />
        <KpiCard label="Facturación total" value={fmtClp(totals.revenueTotal)} icon={<TrendingUp className="h-4 w-4 text-green-500" />} color="green" />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input className="pl-8 h-8 text-xs" placeholder="Buscar nombre, RUT, ciudad…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button onClick={() => setQ("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <Select value={segFilter} onValueChange={(v) => setSegFilter(v as SegFilter)}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Segmento" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="estratégico">Estratégico</SelectItem>
            <SelectItem value="recurrente">Recurrente</SelectItem>
            <SelectItem value="ocasional">Ocasional</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Ordenar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Por riesgo</SelectItem>
            <SelectItem value="revenue">Por facturación</SelectItem>
            <SelectItem value="name">Por nombre</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Cliente</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Segmento</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ciudad</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Facturación</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Saldo pend.</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Órdenes</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground">Salud</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Sin clientes</td></tr>
            )}
            {pg.pageItems.map((c) => {
              const hm = HEALTH_META[c.level];
              const sm = SEGMENT_META[c.segment] ?? SEGMENT_META["recurrente"];
              return (
                <tr key={c.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/customers/${c.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.rut} · {c.industry}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>{sm.label}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.city}</td>
                  <td className="px-4 py-3 text-right font-medium">{c.revenue > 0 ? fmtClp(c.revenue) : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    {c.outstandingAmount > 0
                      ? <span className={c.overdueAmount > 0 ? "text-red-600 font-semibold" : ""}>{fmtClp(c.outstandingAmount)}</span>
                      : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">{c.activeOrders > 0 ? <span className="font-medium">{c.activeOrders}</span> : <span className="text-muted-foreground">0</span>}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <div className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", hm.color, hm.bg)}>
                        <span className="tabular-nums w-5 text-center">{c.score}</span>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun="clientes" />
    </div>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: string; icon: React.ReactNode; color?: "violet"|"amber"|"green" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "violet" && "text-violet-600",
        color === "amber" && "text-amber-500",
        color === "green" && "text-green-600",
      )}>{value}</p>
    </Card>
  );
}
