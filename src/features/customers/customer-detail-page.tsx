import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCustomer, useOrders } from "@/lib/api/hooks";
import type { Order } from "@/mocks/types";

export function CustomerDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: customer, isLoading } = useCustomer(id);
  const { data: orders = [] } = useOrders();

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!customer) return <p className="text-muted-foreground">Cliente no encontrado.</p>;

  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const orderCols: Column<Order>[] = [
    { key: "code", header: "Código", render: (o) => <span className="font-medium">{o.code}</span> },
    { key: "route", header: "Ruta", render: (o) => `${o.origin} → ${o.destination}` },
    { key: "total", header: "Total", render: (o) => `$${o.cost.total.toLocaleString("es-CL")}` },
    { key: "status", header: "Estado", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/customers")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={customer.name} subtitle={`RUT ${customer.rut}`} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Datos de contacto</h3>
          <Spec label="Contacto" value={customer.contact} />
          <Spec label="Email" value={customer.email} />
          <Spec label="Teléfono" value={customer.phone} />
          <Spec label="Ciudad" value={customer.city} />
          <Spec label="Órdenes activas" value={String(customer.activeOrders)} />
        </Card>
        <div className="lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Órdenes del cliente</h3>
          <DataTable columns={orderCols} rows={customerOrders} onRowClick={(o) => navigate(`/orders/${o.id}`)}
            empty="Sin órdenes registradas" />
        </div>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span><span className="font-medium text-right">{value}</span>
    </div>
  );
}
