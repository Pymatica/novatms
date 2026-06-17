import { useMemo } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { ChartCard } from "@/components/shared/chart-card";
import { useInvoices, useOrders } from "@/lib/api/hooks";
import { revenueVsCost, otifTrend, fleetByBranch } from "@/mocks/bi";

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#22c55e", "#ef4444", "#a855f7"];

export function ReportsPage() {
  const { data: invoices = [] } = useInvoices();
  const { data: orders = [] } = useOrders();

  const topCustomers = useMemo(() => {
    const byCustomer = new Map<string, number>();
    for (const inv of invoices) byCustomer.set(inv.customerName, (byCustomer.get(inv.customerName) ?? 0) + inv.total);
    return Array.from(byCustomer.entries())
      .map(([name, total]) => ({ name, total: Math.round(total / 1000) }))
      .sort((a, b) => b.total - a.total).slice(0, 6);
  }, [invoices]);

  const costByCategory = useMemo(() => {
    const acc = { Flete: 0, Peajes: 0, Combustible: 0, Otros: 0 };
    for (const o of orders) {
      acc.Flete += o.cost.freight; acc.Peajes += o.cost.tolls;
      acc.Combustible += o.cost.fuel; acc.Otros += o.cost.other;
    }
    return Object.entries(acc).map(([name, value]) => ({ name, value: Math.round(value / 1000) }));
  }, [orders]);

  return (
    <div>
      <PageHeader title="Reportería / BI" subtitle="Analítica gerencial de la operación" />
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <ChartCard title="Ingresos vs Costos (MM$)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueVsCost}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" /><YAxis className="text-xs" /><Tooltip /><Legend />
              <Bar dataKey="ingresos" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="costos" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Tendencia OTIF (%)">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={otifTrend}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" /><YAxis domain={[88, 96]} className="text-xs" /><Tooltip />
              <Line type="monotone" dataKey="otif" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Top clientes por facturación (M$)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topCustomers} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis type="number" className="text-xs" /><YAxis type="category" dataKey="name" width={120} className="text-xs" /><Tooltip />
              <Bar dataKey="total" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Costos por categoría (M$)">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={costByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {costByCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Legend /><Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Utilización de flota por sucursal (%)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fleetByBranch}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="branch" className="text-xs" /><YAxis domain={[0, 100]} className="text-xs" /><Tooltip />
              <Bar dataKey="utilizacion" fill="#a855f7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
