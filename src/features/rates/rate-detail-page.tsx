import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Calculator, FileText, MapPin, Truck, CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRate, useRateStats } from "@/lib/api/hooks";
import {
  chargeBreakdown, rateValidityStatus, daysUntilExpiry, standardCharge,
  CATEGORY_META, VALIDITY_META,
  fmtClp, fmtKm,
} from "./rate-metrics";
import { cn } from "@/lib/utils";

const NOW = new Date("2026-06-17T00:00:00Z");

export function RateDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: rate, isLoading } = useRate(id);
  const { data: stats } = useRateStats(id);
  const [calcKm, setCalcKm] = useState("");

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!rate) return <p className="text-muted-foreground p-4">Tarifa no encontrada.</p>;

  const validity = rateValidityStatus(rate, NOW);
  const daysLeft  = daysUntilExpiry(rate.validTo, NOW);
  const vm = VALIDITY_META[validity];
  const cm = CATEGORY_META[rate.category];
  const std = standardCharge(rate);

  const customKm = parseInt(calcKm, 10);
  const custom = !isNaN(customKm) && customKm > 0 ? chargeBreakdown(rate, customKm) : null;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/rates")} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver
      </Button>

      <PageHeader
        title={rate.code}
        subtitle={`${rate.origin} → ${rate.destination} · ${rate.vehicleType} · ${fmtKm(rate.distanceKm)}`}
        action={
          <div className="flex items-center gap-2">
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", cm.color, cm.bg)}>{cm.label}</span>
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", vm.color, vm.bg)}>{vm.label}</span>
          </div>
        }
      />

      {/* Alert banner for expiry */}
      {validity !== "vigente" && (
        <div className={cn(
          "rounded-lg px-4 py-2.5 mb-4 text-sm font-medium flex items-center gap-2",
          validity === "por_vencer" ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-red-50 text-red-800 border border-red-200",
        )}>
          <CalendarCheck className="h-4 w-4 shrink-0" />
          {validity === "por_vencer"
            ? `Esta tarifa vence en ${daysLeft} día${daysLeft !== 1 ? "s" : ""} (${rate.validTo}). Considera renovarla antes del vencimiento.`
            : `Esta tarifa venció el ${rate.validTo} (hace ${Math.abs(daysLeft)} días). No debe usarse para nuevos contratos.`}
        </div>
      )}

      {/* KPI strip */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <MiniKpi label="Órdenes" value={stats.totalOrders} />
          <MiniKpi label="Completadas" value={stats.completedOrders} />
          <MiniKpi label="Total facturado" value={fmtClp(stats.totalBilled)} isText />
          <MiniKpi label="Contratos" value={stats.contractCount} />
        </div>
      )}

      <Tabs defaultValue="condiciones">
        <TabsList className="mb-4">
          <TabsTrigger value="condiciones"><FileText className="h-3.5 w-3.5 mr-1.5" />Condiciones</TabsTrigger>
          <TabsTrigger value="calculo"><Calculator className="h-3.5 w-3.5 mr-1.5" />Calculadora</TabsTrigger>
          <TabsTrigger value="uso"><Truck className="h-3.5 w-3.5 mr-1.5" />Uso ({stats?.totalOrders ?? 0})</TabsTrigger>
          <TabsTrigger value="contratos"><MapPin className="h-3.5 w-3.5 mr-1.5" />Contratos ({stats?.contractCount ?? 0})</TabsTrigger>
        </TabsList>

        {/* ── Tab Condiciones ── */}
        <TabsContent value="condiciones">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Estructura de precio</h3>
              <Row label="Precio por km" value={fmtClp(rate.pricePerKm)} highlight />
              <Row label="Tarifa base" value={fmtClp(rate.baseFee)} />
              <Row label="Cargo mínimo" value={fmtClp(rate.minCharge)} />
              <Separator />
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Recargos</h3>
              <Row label="Recargo peaje" value={`${rate.tollSurchargePercentage}%`} />
              <Row label="Ajuste combustible" value={`${rate.fuelSurchargePercentage}%`} />
              <Separator />
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Vigencia</h3>
              <Row label="Desde" value={rate.validFrom} />
              <Row label="Hasta" value={rate.validTo} />
              <Row label="Estado"
                value={<span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", vm.color, vm.bg)}>{vm.label}</span>}
              />
            </Card>

            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Ruta estándar · {fmtKm(rate.distanceKm)}</h3>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Flete base</span>
                <span className="font-medium tabular-nums">{fmtClp(std.base)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">$/km × {rate.distanceKm} km</span>
                <span className="font-medium tabular-nums">{fmtClp(std.perKm)}</span>
              </div>
              {std.minApplied && (
                <div className="flex justify-between items-center text-sm text-amber-600">
                  <span>Mínimo aplicado</span>
                  <span className="font-medium tabular-nums">{fmtClp(rate.minCharge)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Subtotal flete</span>
                <span className="font-medium tabular-nums">{fmtClp(std.freight)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Recargo peaje ({rate.tollSurchargePercentage}%)</span>
                <span className="tabular-nums">{fmtClp(std.tollSurcharge)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Ajuste combustible ({rate.fuelSurchargePercentage}%)</span>
                <span className="tabular-nums">{fmtClp(std.fuelSurcharge)}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="font-semibold">Total estimado</span>
                <span className="text-lg font-bold tabular-nums">{fmtClp(std.total)}</span>
              </div>
              {rate.notes && (
                <>
                  <Separator />
                  <p className="text-xs text-muted-foreground italic">{rate.notes}</p>
                </>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* ── Tab Calculadora ── */}
        <TabsContent value="calculo">
          <Card className="p-4 max-w-lg">
            <h3 className="font-semibold mb-3">Simulador de flete</h3>
            <div className="flex gap-2 mb-4">
              <Input
                type="number" min={1} placeholder="Ingrese distancia en km…"
                value={calcKm} onChange={(e) => setCalcKm(e.target.value)}
                className="h-9"
              />
            </div>
            {custom ? (
              <div className="space-y-2">
                <CalcRow label="Tarifa base" value={fmtClp(custom.base)} />
                <CalcRow label={`$/km × ${customKm} km`} value={fmtClp(custom.perKm)} />
                {custom.minApplied && (
                  <CalcRow label="Mínimo aplicado" value={fmtClp(rate.minCharge)} highlight="amber" />
                )}
                <Separator />
                <CalcRow label="Subtotal flete" value={fmtClp(custom.freight)} />
                <CalcRow label={`Recargo peaje (${rate.tollSurchargePercentage}%)`} value={fmtClp(custom.tollSurcharge)} />
                <CalcRow label={`Ajuste combustible (${rate.fuelSurchargePercentage}%)`} value={fmtClp(custom.fuelSurcharge)} />
                <Separator />
                <div className="flex justify-between items-center pt-1">
                  <span className="font-bold text-base">Total a cobrar</span>
                  <span className="text-xl font-bold text-primary tabular-nums">{fmtClp(custom.total)}</span>
                </div>
                {custom.minApplied && (
                  <p className="text-xs text-amber-600 mt-1">* Se aplicó el cargo mínimo de {fmtClp(rate.minCharge)} porque el cálculo era inferior.</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Ingresa una distancia para calcular el flete estimado.</p>
            )}
          </Card>
        </TabsContent>

        {/* ── Tab Uso / Órdenes ── */}
        <TabsContent value="uso">
          {!stats || stats.orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin órdenes registradas con esta tarifa.</p>
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Cliente</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Ruta</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Flete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.orders.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <Link to={`/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.code}</Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{o.customerName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{o.origin} → {o.destination}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmtClp(o.cost.freight)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/20">
                  <tr>
                    <td colSpan={4} className="px-4 py-2 text-xs text-muted-foreground font-semibold">Total facturado</td>
                    <td className="px-4 py-2 text-right font-bold tabular-nums">{fmtClp(stats.totalBilled)}</td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          )}
        </TabsContent>

        {/* ── Tab Contratos ── */}
        <TabsContent value="contratos">
          {!stats || stats.contracts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Esta tarifa no está incluida en ningún contrato activo.</p>
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Código</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Parte</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Tipo</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Estado</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground">Valor anual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.contracts.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <Link to={`/contracts/${c.id}`} className="font-medium text-primary hover:underline">{c.code}</Link>
                      </td>
                      <td className="px-4 py-3">{c.partyName}</td>
                      <td className="px-4 py-3 text-muted-foreground capitalize">{c.partyType}</td>
                      <td className="px-4 py-3">
                        <ContractStatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">{fmtClp(c.annualValue)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/20">
                  <tr>
                    <td colSpan={4} className="px-4 py-2 text-xs text-muted-foreground font-semibold">Valor contractual total</td>
                    <td className="px-4 py-2 text-right font-bold tabular-nums">{fmtClp(stats.contractValue)}</td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function Row({ label, value, highlight }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={cn("font-medium text-right tabular-nums", highlight && "text-base font-bold")}>{value}</span>
    </div>
  );
}

function CalcRow({ label, value, highlight }: { label: string; value: string; highlight?: "amber" }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className={cn("text-muted-foreground", highlight === "amber" && "text-amber-600")}>{label}</span>
      <span className={cn("tabular-nums font-medium", highlight === "amber" && "text-amber-600")}>{value}</span>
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

const ORDER_STATUS_LABEL: Record<string, string> = {
  borrador: "Borrador", planificada: "Planificada", en_transito: "En tránsito",
  entregada: "Entregada", cancelada: "Cancelada",
};
const ORDER_STATUS_STYLE: Record<string, string> = {
  borrador:    "bg-slate-100 text-slate-700",
  planificada: "bg-blue-50 text-blue-700",
  en_transito: "bg-violet-50 text-violet-700",
  entregada:   "bg-green-50 text-green-700",
  cancelada:   "bg-red-50 text-red-700",
};
function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", ORDER_STATUS_STYLE[status] ?? "bg-muted text-muted-foreground")}>
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}

const CONTRACT_STATUS_STYLE: Record<string, string> = {
  vigente:    "bg-green-50 text-green-700",
  por_vencer: "bg-amber-50 text-amber-700",
  vencido:    "bg-red-50 text-red-700",
  borrador:   "bg-slate-100 text-slate-700",
};
const CONTRACT_STATUS_LABEL: Record<string, string> = {
  vigente: "Vigente", por_vencer: "Por vencer", vencido: "Vencido", borrador: "Borrador",
};
function ContractStatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", CONTRACT_STATUS_STYLE[status] ?? "bg-muted text-muted-foreground")}>
      {CONTRACT_STATUS_LABEL[status] ?? status}
    </span>
  );
}
