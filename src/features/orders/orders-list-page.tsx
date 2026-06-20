import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrders } from "@/lib/api/hooks";
import type { Order, OrderStatus } from "@/mocks/types";

const STATUSES: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all",       label: "Todos los estados" },
  { value: "pendiente", label: "Pendiente" },
  { value: "asignada",  label: "Asignada" },
  { value: "en_curso",  label: "En curso" },
  { value: "entregada", label: "Entregada" },
  { value: "cancelada", label: "Cancelada" },
];

export function OrdersListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [q, setQ] = useState("");
  const { data: orders = [], isLoading } = useOrders({ status: status === "all" ? undefined : status, q: q || undefined });

  const cols: Column<Order>[] = [
    { key: "code", header: "Código", render: (o) => <span className="font-medium">{o.code}</span> },
    { key: "customer", header: "Cliente", render: (o) => o.customerName },
    { key: "route", header: "Ruta", render: (o) => `${o.origin} → ${o.destination}` },
    { key: "weight", header: "Peso", render: (o) => `${o.cargo.weightKg.toLocaleString("es-CL")} kg` },
    { key: "total", header: "Total", render: (o) => `$${o.cost.total.toLocaleString("es-CL")}` },
    { key: "status", header: "Estado", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Órdenes de Transporte"
        subtitle="Gestión de órdenes y su ciclo de vida"
        action={
          <Button onClick={() => navigate("/orders/new")}>
            <Plus className="h-4 w-4 mr-1" />Nueva orden
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por código o cliente…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={status} onValueChange={(v) => setStatus(v as OrderStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={orders} onRowClick={(o) => navigate(`/orders/${o.id}`)}
        empty={isLoading ? "Cargando…" : "Sin órdenes"} pageSize={10} noun="órdenes" />
    </div>
  );
}
