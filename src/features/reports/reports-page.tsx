import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { useTrips, useOrders, useVehicles, useLiquidations, useInvoices } from "@/lib/api/hooks";
import {
  corridorCptkm, corridorOtif, fleetComparison, monthlyFinancial,
  globalOtif, avgCptkmAll, fmtCptkm, fmtClp,
} from "./analytics-metrics";
import type { Order, Vehicle, TripLiquidation } from "@/mocks/types";
import { cn } from "@/lib/utils";

const TABS = ["Eficiencia", "OTIF", "Costos", "Flota"] as const;
type Tab = (typeof TABS)[number];

const kpi = (label: string, value: string, sub?: string, cls?: string) => (
  <div className="rounded-lg border bg-card p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={cn("text-2xl font-bold mt-1", cls)}>{value}</p>
    {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
  </div>
);

export function ReportsPage() {
  const [tab, setTab] = useState<Tab>("Eficiencia");

  const { data: trips = [] }        = useTrips();
  const { data: orders = [] }       = useOrders();
  const { data: vehicles = [] }     = useVehicles();
  const { data: liquidations = [] } = useLiquidations();
  const { data: invoices = [] }     = useInvoices();

  const orderMap = useMemo(() => new Map<string, Order>(orders.map((o) => [o.id, o])), [orders]);
  const vehicleMap = useMemo(() => new Map<string, Vehicle>(vehicles.map((v) => [v.id, v])), [vehicles]);
  const liqMap = useMemo(
    () => new Map<string, TripLiquidation>(liquidations.map((l) => [l.tripId, l])),
    [liquidations],
  );

  const cptkm   = useMemo(() => corridorCptkm(trips, orderMap, liqMap), [trips, orderMap, liqMap]);
  const otif    = useMemo(() => corridorOtif(trips, orderMap), [trips, orderMap]);
  const fleet   = useMemo(() => fleetComparison(trips, orderMap, vehicleMap, liqMap), [trips, orderMap, vehicleMap, liqMap]);
  const monthly = useMemo(() => monthlyFinancial(invoices, liquidations), [invoices, liquidations]);

  const gOtif   = useMemo(() => globalOtif(trips), [trips]);
  const avgCptk = useMemo(() => avgCptkmAll(cptkm), [cptkm]);

  return (
    <div>
      <PageHeader title="Reportería / BI" subtitle="Analítica gerencial de la operación" />

      {/* tab bar */}
      <div className="flex gap-1 border-b mb-4">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Eficiencia ────────────────────────────────────────────── */}
      {tab === "Eficiencia" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {kpi("Costo promedio", fmtCptkm(avgCptk), "Global CPT-km")}
            {kpi("OTIF global", `${gOtif}%`, "Viajes a tiempo y completos",
              gOtif >= 90 ? "text-emerald-600" : gOtif >= 75 ? "text-amber-600" : "text-red-600")}
            {kpi("Corredores activos", String(cptkm.length), "con al menos 1 viaje completado")}
            {kpi("Viajes analizados", String(trips.filter((t) => t.status === "completado").length), "completados")}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Costo por tonne-km por corredor (CLP/t·km)</h3>
            {cptkm.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Sin datos de viajes completados</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={cptkm} layout="vertical" margin={{ left: 140, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" className="text-xs" />
                  <YAxis type="category" dataKey="corridor" width={136} className="text-xs" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString("es-CL")}`, "CPT-km"]} />
                  <Bar dataKey="cptkm" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Detalle de corredores</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 font-medium">Corredor</th>
                  <th className="text-right py-2 font-medium">Viajes</th>
                  <th className="text-right py-2 font-medium">Dist. prom.</th>
                  <th className="text-right py-2 font-medium">Peso prom.</th>
                  <th className="text-right py-2 font-medium">CPT-km</th>
                  <th className="text-right py-2 font-medium">Costo total</th>
                </tr>
              </thead>
              <tbody>
                {cptkm.map((row) => (
                  <tr key={row.corridor} className="border-b last:border-0">
                    <td className="py-2">{row.corridor}</td>
                    <td className="text-right py-2 text-muted-foreground">{row.tripCount}</td>
                    <td className="text-right py-2 text-muted-foreground">{row.avgDistanceKm} km</td>
                    <td className="text-right py-2 text-muted-foreground">{row.avgWeightTonne.toFixed(1)} t</td>
                    <td className="text-right py-2 font-medium">${row.cptkm.toLocaleString("es-CL")}</td>
                    <td className="text-right py-2 text-muted-foreground">{fmtClp(row.totalCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── OTIF ─────────────────────────────────────────────────── */}
      {tab === "OTIF" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {kpi("OTIF global", `${gOtif}%`, "a tiempo y completo",
              gOtif >= 90 ? "text-emerald-600" : gOtif >= 75 ? "text-amber-600" : "text-red-600")}
            {kpi("Corredores < 80%", String(otif.filter((o) => o.otifPct < 80).length), "requieren atención")}
            {kpi("Viajes retrasados", String(otif.reduce((s, o) => s + o.delayedCount, 0)), "acumulado")}
            {kpi("Mejor corredor",
              otif.length > 0 ? `${[...otif].sort((a, b) => b.otifPct - a.otifPct)[0].otifPct}%` : "—",
              otif.length > 0 ? [...otif].sort((a, b) => b.otifPct - a.otifPct)[0].corridor : undefined,
            )}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">OTIF por corredor — peores primero</h3>
            {otif.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Sin suficientes datos por corredor (mínimo 2 viajes)</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={otif} layout="vertical" margin={{ left: 140, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} className="text-xs" unit="%" />
                  <YAxis type="category" dataKey="corridor" width={136} className="text-xs" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => [`${v}%`]} />
                  <Bar dataKey="otifPct"   name="OTIF"    fill="#22c55e" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="onTimePct" name="A tiempo" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  <Legend />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Detalle por corredor</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 font-medium">Corredor</th>
                  <th className="text-right py-2 font-medium">Viajes</th>
                  <th className="text-right py-2 font-medium">OTIF</th>
                  <th className="text-right py-2 font-medium">A tiempo</th>
                  <th className="text-right py-2 font-medium">Completo</th>
                  <th className="text-right py-2 font-medium">Retrasados</th>
                </tr>
              </thead>
              <tbody>
                {otif.map((row) => (
                  <tr key={row.corridor} className="border-b last:border-0">
                    <td className="py-2">{row.corridor}</td>
                    <td className="text-right py-2 text-muted-foreground">{row.tripCount}</td>
                    <td className={cn("text-right py-2 font-semibold",
                      row.otifPct >= 90 ? "text-emerald-600" : row.otifPct >= 75 ? "text-amber-600" : "text-red-600")}>
                      {row.otifPct}%
                    </td>
                    <td className="text-right py-2">{row.onTimePct}%</td>
                    <td className="text-right py-2">{row.inFullPct}%</td>
                    <td className="text-right py-2 text-red-600">{row.delayedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Costos ───────────────────────────────────────────────── */}
      {tab === "Costos" && (() => {
        const lastMonth = monthly.length > 0 ? monthly[monthly.length - 1] : null;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpi("Ingresos últimos 30d", lastMonth ? `${lastMonth.revenue}MM$` : "—")}
              {kpi("Costos últimos 30d", lastMonth ? `${lastMonth.cost}MM$` : "—")}
              {kpi("Margen últimos 30d", lastMonth ? `${lastMonth.marginPct}%` : "—",
                undefined,
                lastMonth && lastMonth.marginPct >= 15 ? "text-emerald-600" : lastMonth && lastMonth.marginPct >= 0 ? "text-amber-600" : "text-red-600")}
              {kpi("Meses con datos", String(monthly.length))}
            </div>

            <div className="rounded-lg border bg-card p-4">
              <h3 className="text-sm font-semibold mb-3">Ingresos vs Costos mensuales (MM$)</h3>
              {monthly.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">Sin datos de facturas o liquidaciones aprobadas</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={monthly} margin={{ left: 8, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" className="text-xs" />
                    <YAxis className="text-xs" unit="MM$" />
                    <Tooltip formatter={(v: number) => [`${v}MM$`]} />
                    <Legend />
                    <Bar dataKey="revenue" name="Ingresos" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="cost"    name="Costos"   fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="margin"  name="Margen"   fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="rounded-lg border bg-card p-4">
              <h3 className="text-sm font-semibold mb-3">Detalle mensual</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground text-xs">
                    <th className="text-left py-2 font-medium">Mes</th>
                    <th className="text-right py-2 font-medium">Ingresos</th>
                    <th className="text-right py-2 font-medium">Costos</th>
                    <th className="text-right py-2 font-medium">Margen</th>
                    <th className="text-right py-2 font-medium">Margen %</th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.map((row) => (
                    <tr key={row.month} className="border-b last:border-0">
                      <td className="py-2 font-medium">{row.label}</td>
                      <td className="text-right py-2">{row.revenue}MM$</td>
                      <td className="text-right py-2">{row.cost}MM$</td>
                      <td className={cn("text-right py-2", row.margin >= 0 ? "text-emerald-600" : "text-red-600")}>
                        {row.margin}MM$
                      </td>
                      <td className={cn("text-right py-2 font-semibold",
                        row.marginPct >= 15 ? "text-emerald-600" : row.marginPct >= 0 ? "text-amber-600" : "text-red-600")}>
                        {row.marginPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* ── Flota ────────────────────────────────────────────────── */}
      {tab === "Flota" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {fleet.map((seg) => (
              kpi(
                seg.segment === "propia" ? "Flota propia — viajes" : "Subcontratada — viajes",
                String(seg.tripCount),
                `CPK promedio: $${seg.avgCpk.toLocaleString("es-CL")}/km`,
              )
            ))}
            {fleet.map((seg) => (
              kpi(
                `${seg.segment === "propia" ? "Propia" : "Subcontratada"} — fill rate`,
                `${seg.avgFillRatePct}%`,
                `OTIF: ${seg.onTimeRatePct}%`,
                seg.avgFillRatePct >= 70 ? "text-emerald-600" : "text-amber-600",
              )
            ))}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Comparativo flota propia vs. subcontratada</h3>
            {fleet.length < 2 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Se necesitan viajes en ambos segmentos para comparar</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={fleet} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="segment" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avgFillRatePct" name="Fill rate (%)"    fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avgMarginPct"   name="Margen (%)"       fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="onTimeRatePct"  name="A tiempo (%)"     fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Métricas por segmento</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 font-medium">Segmento</th>
                  <th className="text-right py-2 font-medium">Viajes</th>
                  <th className="text-right py-2 font-medium">CPK prom.</th>
                  <th className="text-right py-2 font-medium">Fill rate</th>
                  <th className="text-right py-2 font-medium">Margen</th>
                  <th className="text-right py-2 font-medium">A tiempo</th>
                  <th className="text-right py-2 font-medium">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {fleet.map((row) => (
                  <tr key={row.segment} className="border-b last:border-0">
                    <td className="py-2 font-medium capitalize">{row.segment}</td>
                    <td className="text-right py-2">{row.tripCount}</td>
                    <td className="text-right py-2">${row.avgCpk.toLocaleString("es-CL")}/km</td>
                    <td className={cn("text-right py-2",
                      row.avgFillRatePct >= 70 ? "text-emerald-600" : "text-amber-600")}>
                      {row.avgFillRatePct}%
                    </td>
                    <td className={cn("text-right py-2",
                      row.avgMarginPct >= 10 ? "text-emerald-600" : row.avgMarginPct >= 0 ? "text-amber-600" : "text-red-600")}>
                      {row.avgMarginPct}%
                    </td>
                    <td className={cn("text-right py-2",
                      row.onTimeRatePct >= 85 ? "text-emerald-600" : "text-amber-600")}>
                      {row.onTimeRatePct}%
                    </td>
                    <td className="text-right py-2 text-muted-foreground">{fmtClp(row.totalRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
