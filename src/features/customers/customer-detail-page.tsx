import { useParams, useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Building2, CreditCard, Package, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCustomer, useCustomerStats } from "@/lib/api/hooks";
import {
  customerHealthScore, healthLevel, HEALTH_META, SEGMENT_META,
  fmtClp, creditUtilizationPct,
} from "./customer-health";
import { cn } from "@/lib/utils";
import type { Order } from "@/mocks/types";

type Tab = "resumen" | "ordenes" | "facturas";

export function CustomerDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("resumen");
  const { data: customer, isLoading } = useCustomer(id);
  const { data: stats } = useCustomerStats(id);

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!customer) return <p className="text-muted-foreground p-4">Cliente no encontrado.</p>;

  const score = stats
    ? customerHealthScore({
        invoicesOverdue: stats.invoicesOverdue,
        overdueAmount: stats.overdueAmount,
        outstandingAmount: stats.outstandingAmount,
        creditLimit: customer.creditLimit,
        activeOrders: stats.activeOrders,
        totalOrders: stats.totalOrders,
      })
    : null;
  const level = score !== null ? healthLevel(score) : null;
  const hm = level ? HEALTH_META[level] : null;
  const sm = SEGMENT_META[customer.segment] ?? SEGMENT_META["recurrente"];
  const creditPct = stats ? creditUtilizationPct(stats.outstandingAmount, customer.creditLimit) : 0;
  const otifPct = stats && stats.totalOrders > 0 ? Math.round((stats.deliveredOrders / stats.totalOrders) * 100) : 0;

  return (
    <div>
      {/* Back + header */}
      <button onClick={() => navigate("/customers")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Clientes
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{customer.name}</h1>
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>{sm.label}</span>
            {hm && score !== null && (
              <span className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold", hm.color, hm.bg)}>
                {hm.label} · {score}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">RUT {customer.rut} · Cliente desde {new Date(customer.since).toLocaleDateString("es-CL", { year: "numeric", month: "long" })}</p>
        </div>
        <Link to={`/orders/new`}>
          <Button size="sm" variant="outline"><Package className="h-4 w-4 mr-1" /> Nueva orden</Button>
        </Link>
      </div>

      {/* KPI strip */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <KpiCard label="Facturación total" value={fmtClp(stats.revenueTotal)} icon={<TrendingUp className="h-4 w-4 text-green-500" />} color="green" />
          <KpiCard label="Total órdenes" value={String(stats.totalOrders)} sub={`${stats.activeOrders} activas`} icon={<Package className="h-4 w-4 text-blue-500" />} color="blue" />
          <KpiCard label="OTIF" value={`${otifPct}%`} sub={`${stats.deliveredOrders} entregadas`} icon={<CheckCircle2 className="h-4 w-4 text-violet-500" />} color="violet" />
          <KpiCard
            label="Saldo pendiente"
            value={fmtClp(stats.outstandingAmount)}
            sub={stats.invoicesOverdue > 0 ? `${stats.invoicesOverdue} vencida${stats.invoicesOverdue > 1 ? "s" : ""}` : "Al día"}
            icon={<CreditCard className="h-4 w-4 text-amber-500" />}
            color={stats.invoicesOverdue > 0 ? "red" : "green"}
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b mb-4">
        {(["resumen", "ordenes", "facturas"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px",
              tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}>
            {t === "ordenes" ? "Órdenes" : t.charAt(0).toUpperCase() + t.slice(1)}
            {t === "ordenes" && stats ? ` (${stats.totalOrders})` : ""}
            {t === "facturas" && stats ? ` (${stats.invoiceList.length})` : ""}
          </button>
        ))}
      </div>

      {/* Tab: Resumen */}
      {tab === "resumen" && (
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Contacto */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Datos de contacto</h3>
            <InfoRow icon={<Building2 className="h-3.5 w-3.5" />} label={customer.contact} />
            <InfoRow icon={<Mail className="h-3.5 w-3.5" />} label={customer.email} href={`mailto:${customer.email}`} />
            <InfoRow icon={<Phone className="h-3.5 w-3.5" />} label={customer.phone} href={`tel:${customer.phone}`} />
            <InfoRow icon={<MapPin className="h-3.5 w-3.5" />} label={customer.city} />
            <InfoRow icon={<Calendar className="h-3.5 w-3.5" />} label={`Pago a ${customer.paymentDays} días`} />
            <div className="pt-1 border-t">
              <p className="text-xs text-muted-foreground mb-0.5">Industria</p>
              <p className="text-sm font-medium">{customer.industry}</p>
            </div>
          </Card>

          {/* Crédito y finanzas */}
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Condiciones comerciales</h3>
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Límite de crédito</span>
                <span>{fmtClp(customer.creditLimit)}</span>
              </div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Utilizado</span>
                <span className={cn("font-semibold", creditPct > 90 ? "text-red-600" : creditPct > 70 ? "text-amber-500" : "text-green-600")}>
                  {fmtClp(stats?.outstandingAmount ?? 0)} ({creditPct}%)
                </span>
              </div>
              {/* Credit bar */}
              <div className="w-full bg-muted rounded-full h-2 mt-1.5">
                <div
                  className={cn("h-2 rounded-full transition-all", creditPct > 90 ? "bg-red-500" : creditPct > 70 ? "bg-amber-400" : "bg-green-500")}
                  style={{ width: `${Math.min(creditPct, 100)}%` }}
                />
              </div>
            </div>

            {stats && (
              <div className="pt-2 border-t space-y-2">
                <FinRow label="Facturas pagadas" value={String(stats.invoicesPaid)} color="text-green-600" />
                <FinRow label="Facturas pendientes" value={String(stats.invoicesPending)} color="text-amber-500" />
                <FinRow label="Facturas vencidas" value={String(stats.invoicesOverdue)} color={stats.invoicesOverdue > 0 ? "text-red-600 font-semibold" : ""} />
                {stats.overdueAmount > 0 && (
                  <div className="flex items-center gap-1.5 pt-1 text-red-600">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span className="text-xs font-semibold">{fmtClp(stats.overdueAmount)} en mora</span>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Distribución facturas */}
          {stats && (
            <Card className="p-4">
              <h3 className="text-sm font-semibold mb-3">Distribución de facturación</h3>
              <DistBar label="Pagado" value={stats.invoicesPaid} total={stats.invoiceList.length} color="bg-green-500" />
              <DistBar label="Pendiente" value={stats.invoicesPending} total={stats.invoiceList.length} color="bg-amber-400" />
              <DistBar label="Vencido" value={stats.invoicesOverdue} total={stats.invoiceList.length} color="bg-red-500" />
              <div className="mt-4 pt-3 border-t">
                <p className="text-xs text-muted-foreground mb-0.5">Ingresos totales</p>
                <p className="text-2xl font-bold text-green-600">{fmtClp(stats.revenueTotal)}</p>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Tab: Órdenes */}
      {tab === "ordenes" && stats && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ruta</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Fecha plan.</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Total</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.orders.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-muted-foreground text-xs">Sin órdenes</td></tr>
              )}
              {(stats.orders as Order[]).map((o) => (
                <tr key={o.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/orders/${o.id}`)}>
                  <td className="px-4 py-3 font-medium">{o.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.origin} → {o.destination}</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(o.plannedDate).toLocaleDateString("es-CL")}</td>
                  <td className="px-4 py-3 text-right font-medium">${o.cost.total.toLocaleString("es-CL")}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Tab: Facturas */}
      {tab === "facturas" && stats && (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30">
              <tr>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">N° Factura</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Fecha emisión</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Vencimiento</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Monto</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.invoiceList.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-muted-foreground text-xs">Sin facturas</td></tr>
              )}
              {stats.invoiceList.map((inv) => (
                <tr key={inv.id} className={cn("hover:bg-muted/50 cursor-pointer transition-colors", inv.status === "vencida" && "bg-red-50/50 dark:bg-red-950/20")} onClick={() => navigate(`/invoices/${inv.id}`)}>
                  <td className="px-4 py-3 font-medium">{inv.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(inv.issuedAt).toLocaleDateString("es-CL")}</td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(inv.dueDate).toLocaleDateString("es-CL")}</td>
                  <td className="px-4 py-3 text-right font-medium">{fmtClp(inv.total)}</td>
                  <td className="px-4 py-3"><InvBadge status={inv.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon, color }: { label: string; value: string; sub?: string; icon: React.ReactNode; color?: "green"|"blue"|"violet"|"amber"|"red" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "green" && "text-green-600",
        color === "blue" && "text-blue-600",
        color === "violet" && "text-violet-600",
        color === "amber" && "text-amber-500",
        color === "red" && "text-red-600",
      )}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function InfoRow({ icon, label, href }: { icon: React.ReactNode; label: string; href?: string }) {
  const inner = <span className="text-sm">{label}</span>;
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      {icon}
      {href ? <a href={href} className="text-primary hover:underline text-sm">{label}</a> : inner}
    </div>
  );
}

function FinRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium", color)}>{value}</span>
    </div>
  );
}

function DistBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="mb-2.5">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value} ({Math.round(pct)}%)</span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5">
        <div className={cn("h-1.5 rounded-full", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function InvBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pagada: { label: "Pagada", cls: "text-green-700 bg-green-50 dark:bg-green-950/30" },
    pendiente: { label: "Pendiente", cls: "text-amber-700 bg-amber-50 dark:bg-amber-950/30" },
    vencida: { label: "Vencida", cls: "text-red-700 bg-red-50 dark:bg-red-950/30 font-semibold" },
  };
  const m = map[status] ?? { label: status, cls: "text-muted-foreground" };
  return <span className={cn("px-2 py-0.5 rounded-full text-xs", m.cls)}>{m.label}</span>;
}
