import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { useCustomers } from "@/lib/api/hooks";
import type { Customer } from "@/mocks/types";

export function CustomersListPage() {
  const navigate = useNavigate();
  const { data: customers = [], isLoading } = useCustomers();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return customers;
    return customers.filter((c) =>
      c.name.toLowerCase().includes(needle) || c.rut.toLowerCase().includes(needle) || c.city.toLowerCase().includes(needle),
    );
  }, [customers, q]);

  const cols: Column<Customer>[] = [
    { key: "name", header: "Cliente", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "rut", header: "RUT", render: (c) => c.rut },
    { key: "city", header: "Ciudad", render: (c) => c.city },
    { key: "contact", header: "Contacto", render: (c) => c.contact },
    { key: "email", header: "Email", render: (c) => <span className="text-muted-foreground">{c.email}</span> },
    { key: "active", header: "Órdenes activas", render: (c) => c.activeOrders },
  ];

  return (
    <div>
      <PageHeader title="Clientes" subtitle="Cartera de clientes" />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por nombre, RUT o ciudad…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(c) => navigate(`/customers/${c.id}`)}
        empty={isLoading ? "Cargando…" : "Sin clientes"} />
    </div>
  );
}
