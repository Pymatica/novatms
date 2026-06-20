import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, CartesianGrid } from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { ChartCard } from "@/components/shared/chart-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { useDashboard, useOrders } from "@/lib/api/hooks";
import type { Order } from "@/mocks/types";

const PIE_COLORS = ["#f59e0b", "#22c55e", "#ef4444"];

export function DashboardPage() {
  const navigate = useNavigate();
  const { data: dashboard } = useDashboard();
  const kpis   = dashboard?.kpis ?? [];
  const charts = dashboard ? { deliveriesByDay: dashboard.deliveriesByDay, fleetStatus: dashboard.fleetStatus } : undefined;
  const alerts = dashboard?.alerts ?? [];
  const { data: orders = [] } = useOrders();

  const cols: Column<Order>[] = [
    { key: "code", header: "Código", render: (o) => <span className="font-medium">{o.code}</span> },
    { key: "customer", header: "Cliente", render: (o) => o.customerName },
    { key: "route", header: "Ruta", render: (o) => `${o.origin} → ${o.destination}` },
    { key: "status", header: "Estado", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Dashboard Ejecutivo" subtitle="Visión general de operaciones en tiempo real" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {kpis.map((k) => <KpiCard key={k.id} kpi={k} />)}
      </div>
      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <ChartCard title="Entregas por día">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts?.deliveriesByDay ?? []}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="day" className="text-xs" /><YAxis className="text-xs" /><Tooltip />
              <Bar dataKey="planificadas" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="entregas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Estado de la flota">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={charts?.fleetStatus ?? []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {(charts?.fleetStatus ?? []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Legend /><Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-500" />Alertas</h3>
          <div className="space-y-2">
            {alerts.length === 0 && <p className="text-sm text-muted-foreground">Sin alertas activas</p>}
            {alerts.map((a) => (
              <div key={a.id} className="flex items-start gap-2 text-sm">
                <StatusBadge status={a.severity} /><span className="text-muted-foreground">{a.message}</span>
              </div>
            ))}
          </div>
        </Card>
        <div className="lg:col-span-2">
          <h3 className="text-sm font-semibold mb-3">Últimas órdenes</h3>
          <DataTable columns={cols} rows={orders.slice(0, 6)} onRowClick={(o) => navigate(`/orders/${o.id}`)} />
        </div>
      </div>
    </div>
  );
}
