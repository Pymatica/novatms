import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, FileText, Truck, BarChart2, Tag, ExternalLink, CalendarX, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useContract, useContractStats } from "@/lib/api/hooks";
import {
  contractValidityStatus, daysUntilExpiry,
  slaStatus, estimatedPenalty, monthlyBurnRate, capUtilization,
  STATUS_META, PARTY_TYPE_META, SLA_META,
  fmtClp, fmtClpShort,
} from "./contract-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function ContractDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: contract, isLoading } = useContract(id);
  const { data: stats } = useContractStats(id);

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!contract) return <p className="text-muted-foreground p-4">Contrato no encontrado.</p>;

  const validity    = contractValidityStatus(contract, NOW);
  const daysLeft    = daysUntilExpiry(contract.endDate, NOW);
  const sm          = STATUS_META[validity];
  const ptm         = PARTY_TYPE_META[contract.partyType];
  const partyPath   = contract.partyType === "cliente"
    ? `/customers/${contract.partyId}`
    : `/carriers/${contract.partyId}`;

  // SLA & performance
  const completedTrips = stats?.completedTrips ?? 0;
  const delayedTrips   = stats?.delayedTrips ?? 0;
  const actualOtif     = completedTrips > 0
    ? Math.round(((completedTrips - delayedTrips) / completedTrips) * 100)
    : null;
  const slaSt = actualOtif !== null ? slaStatus(contract.slaOtifTarget, actualOtif) : null;
  const slaMeta = slaSt ? SLA_META[slaSt] : null;
  const penalty = stats
    ? estimatedPenalty({ totalBilled: stats.totalBilled, penaltyPercentage: contract.penaltyPercentage, delayedCount: delayedTrips, completedCount: completedTrips })
    : 0;
  const monthly = monthlyBurnRate(contract.annualValue);
  const capPct  = contract.monthlyCap ? capUtilization(stats?.totalBilled ?? 0, contract.monthlyCap) : null;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/contracts")} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver
      </Button>

      <PageHeader
        title={contract.code}
        subtitle={`${contract.partyName} · ${contract.partyType} · ${contract.rateIds.length} tarifa${contract.rateIds.length !== 1 ? "s" : ""}`}
        action={
          <div className="flex items-center gap-2">
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium capitalize", ptm.color, ptm.bg)}>{ptm.label}</span>
            <span className={cn("flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold", sm.color, sm.bg)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", sm.dot)} />{sm.label}
            </span>
          </div>
        }
      />

      {/* Alert banner */}
      {validity !== "vigente" && validity !== "borrador" && (
        <div className={cn(
          "rounded-lg px-4 py-2.5 mb-4 text-sm font-medium flex items-center gap-2 border",
          validity === "por_vencer" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-red-50 text-red-800 border-red-200",
        )}>
          <CalendarX className="h-4 w-4 shrink-0" />
          {validity === "por_vencer"
            ? `Este contrato vence en ${daysLeft} día${daysLeft !== 1 ? "s" : ""} (${contract.endDate}). Inicia el proceso de renovación.`
            : `Contrato vencido el ${contract.endDate} (hace ${Math.abs(daysLeft)} días). No válido para nuevas operaciones.`}
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <MiniKpi label="Órdenes" value={stats?.orders.length ?? 0} />
        <MiniKpi label="Completadas" value={stats?.completedOrders ?? 0} />
        <MiniKpi label="Total facturado" value={fmtClpShort(stats?.totalBilled ?? 0)} isText />
        <MiniKpi label="Tasa mensual" value={fmtClpShort(monthly)} isText />
      </div>

      <Tabs defaultValue="resumen">
        <TabsList className="mb-4">
          <TabsTrigger value="resumen"><FileText className="h-3.5 w-3.5 mr-1.5" />Resumen</TabsTrigger>
          <TabsTrigger value="tarifas"><Tag className="h-3.5 w-3.5 mr-1.5" />Tarifas ({contract.rateIds.length})</TabsTrigger>
          <TabsTrigger value="ejecucion"><Truck className="h-3.5 w-3.5 mr-1.5" />Ejecución ({stats?.orders.length ?? 0})</TabsTrigger>
          <TabsTrigger value="sla"><BarChart2 className="h-3.5 w-3.5 mr-1.5" />SLA / Desempeño</TabsTrigger>
        </TabsList>

        {/* ── Tab Resumen ── */}
        <TabsContent value="resumen">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Términos */}
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Términos del contrato</h3>
              <Row label="Código" value={contract.code} />
              <Row label="Firmado" value={contract.signedAt ?? "—"} />
              <Row label="Vigencia" value={`${contract.startDate} → ${contract.endDate}`} />
              <Row label="Valor anual" value={fmtClp(contract.annualValue)} highlight />
              <Row label="Tasa mensual" value={fmtClp(monthly)} />
              {contract.monthlyCap && <Row label="Cap mensual" value={fmtClp(contract.monthlyCap)} />}
              <Separator />
              <Row label="SLA OTIF target" value={`${contract.slaOtifTarget}%`} />
              <Row label="Penalidad por incumplimiento" value={`${contract.penaltyPercentage}%`} />
              <Separator />
              <Link to={partyPath} className="flex items-center gap-2 text-sm text-primary hover:underline pt-1">
                <ExternalLink className="h-4 w-4" />Ver {contract.partyType}: {contract.partyName}
              </Link>
            </Card>

            {/* Contacto + Cláusulas */}
            <div className="space-y-4">
              <Card className="p-4 space-y-2">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Contacto responsable</h3>
                <p className="font-medium">{contract.contactName}</p>
                <a href={`mailto:${contract.contactEmail}`} className="text-sm text-primary hover:underline">{contract.contactEmail}</a>
              </Card>

              {contract.notes && (
                <Card className="p-4">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-2">Notas</h3>
                  <p className="text-sm text-muted-foreground italic">{contract.notes}</p>
                </Card>
              )}

              <Card className="p-4">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Cláusulas principales</h3>
                <div className="space-y-3">
                  {contract.clauses.map((cl, i) => (
                    <div key={i}>
                      <p className="font-medium text-sm">{cl.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{cl.description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ── Tab Tarifas ── */}
        <TabsContent value="tarifas">
          {!stats || stats.linkedRates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin tarifas asociadas a este contrato.</p>
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ruta</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tipo vehículo</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Dist. ref.</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">$/km</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tarifa base</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.linkedRates.map((r) => (
                    <tr key={r.id} className="hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate(`/rates/${r.id}`)}>
                      <td className="px-4 py-3 font-medium">{r.code}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.origin} → {r.destination}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.vehicleType}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{r.distanceKm.toLocaleString("es-CL")} km</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(r.pricePerKm)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmtClp(r.baseFee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </TabsContent>

        {/* ── Tab Ejecución ── */}
        <TabsContent value="ejecucion">
          {!stats || stats.orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin órdenes registradas para esta contraparte.</p>
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Orden</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ruta</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Flete</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.orders.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <Link to={`/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.code}</Link>
                        <p className="text-xs text-muted-foreground">{o.createdAt.slice(0, 10)}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{o.origin} → {o.destination}</td>
                      <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmtClp(o.cost.freight)}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(o.cost.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/20">
                  <tr>
                    <td colSpan={3} className="px-4 py-2 text-xs text-muted-foreground font-semibold">Total facturado (fletes)</td>
                    <td colSpan={2} className="px-4 py-2 text-right font-bold tabular-nums">{fmtClp(stats.totalBilled)}</td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          )}
        </TabsContent>

        {/* ── Tab SLA / Desempeño ── */}
        <TabsContent value="sla">
          <div className="grid md:grid-cols-2 gap-4">
            {/* SLA OTIF */}
            <Card className="p-4 space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">OTIF — Cumplimiento de entregas</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Target contractual</span>
                  <span className="font-semibold">{contract.slaOtifTarget}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">OTIF actual</span>
                  <span className={cn("font-semibold", slaMeta ? slaMeta.color : "text-muted-foreground")}>
                    {actualOtif !== null ? `${actualOtif}%` : "Sin datos"}
                  </span>
                </div>
                {slaMeta && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Estado SLA</span>
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", slaMeta.color, slaMeta.bg)}>{slaMeta.label}</span>
                  </div>
                )}
              </div>

              {actualOtif !== null && (
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>OTIF actual</span><span>{actualOtif}% / {contract.slaOtifTarget}% target</span>
                  </div>
                  <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-3 rounded-full transition-all", actualOtif >= contract.slaOtifTarget ? "bg-green-500" : actualOtif >= contract.slaOtifTarget - 5 ? "bg-amber-400" : "bg-red-500")}
                      style={{ width: `${Math.min(actualOtif, 100)}%` }}
                    />
                    {/* Target marker */}
                    <div className="absolute top-0 bottom-0 w-0.5 bg-slate-600" style={{ left: `${contract.slaOtifTarget}%` }} />
                  </div>
                </div>
              )}

              <Separator />
              <div className="space-y-1.5">
                <StatRow label="Viajes completados" value={completedTrips} />
                <StatRow label="Viajes con retraso" value={delayedTrips} />
                <StatRow label="Penalidad estimada" value={fmtClp(penalty)} highlight={penalty > 0} />
              </div>
            </Card>

            {/* Financiero */}
            <Card className="p-4 space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Ejecución financiera</h3>
              <div className="space-y-2">
                <StatRow label="Valor anual contrato" value={fmtClp(contract.annualValue)} />
                <StatRow label="Tasa mensual" value={fmtClp(monthly)} />
                <StatRow label="Total facturado acumulado" value={fmtClpShort(stats?.totalBilled ?? 0)} />
                {stats && (
                  <StatRow label="Flete promedio por orden" value={fmtClp(stats.avgFreight)} />
                )}
              </div>

              {contract.monthlyCap && capPct !== null && (
                <>
                  <Separator />
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Uso del cap mensual</span>
                      <span className={cn("font-semibold", capPct >= 100 ? "text-red-600" : capPct >= 80 ? "text-amber-500" : "text-green-600")}>{Math.min(capPct, 100)}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-2 rounded-full", capPct >= 100 ? "bg-red-500" : capPct >= 80 ? "bg-amber-400" : "bg-green-500")}
                        style={{ width: `${Math.min(capPct, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Cap: {fmtClp(contract.monthlyCap)}</p>
                  </div>
                </>
              )}

              <Separator />
              <div className="flex items-center gap-2">
                {actualOtif !== null && actualOtif >= contract.slaOtifTarget
                  ? <CheckCircle2 className="h-4 w-4 text-green-500" />
                  : <CalendarX className="h-4 w-4 text-amber-500" />}
                <span className="text-sm">
                  {actualOtif !== null && actualOtif >= contract.slaOtifTarget
                    ? "El contrato cumple el SLA. Sin penalidades aplicables."
                    : `Penalidad estimada por atrasos: ${fmtClp(penalty)}`}
                </span>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={cn("font-medium text-right tabular-nums", highlight && "text-base font-bold")}>{value}</span>
    </div>
  );
}

function StatRow({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium tabular-nums", highlight && "text-red-600 font-bold")}>{value}</span>
    </div>
  );
}

function MiniKpi({ label, value, isText }: { label: string; value: number | string; isText?: boolean }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={cn("font-bold", isText ? "text-xl" : "text-2xl")}>{value}</p>
    </Card>
  );
}

const ORDER_STATUS_STYLE: Record<string, string> = {
  borrador:    "bg-slate-100 text-slate-700",
  planificada: "bg-blue-50 text-blue-700",
  en_transito: "bg-violet-50 text-violet-700",
  entregada:   "bg-green-50 text-green-700",
  cancelada:   "bg-red-50 text-red-700",
};
const ORDER_STATUS_LABEL: Record<string, string> = {
  borrador: "Borrador", planificada: "Planificada", en_transito: "En tránsito",
  entregada: "Entregada", cancelada: "Cancelada",
};
function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", ORDER_STATUS_STYLE[status] ?? "bg-muted text-muted-foreground")}>
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}
