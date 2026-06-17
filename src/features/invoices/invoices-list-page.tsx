import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useInvoices } from "@/lib/api/hooks";
import type { Invoice, InvoiceStatus } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

const STATUSES: { value: InvoiceStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "pagada", label: "Pagada" },
  { value: "pendiente", label: "Pendiente" },
  { value: "vencida", label: "Vencida" },
];

export function InvoicesListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<InvoiceStatus | "all">("all");
  const [q, setQ] = useState("");
  const { data: invoices = [], isLoading } = useInvoices({ status: status === "all" ? undefined : status, q: q || undefined });
  const { data: all = [] } = useInvoices();

  const totals = useMemo(() => ({
    facturado: all.reduce((s, inv) => s + inv.total, 0),
    pendiente: all.filter((inv) => inv.status === "pendiente").reduce((s, inv) => s + inv.total, 0),
    vencido: all.filter((inv) => inv.status === "vencida").reduce((s, inv) => s + inv.total, 0),
  }), [all]);

  const cols: Column<Invoice>[] = [
    { key: "code", header: "Código", render: (inv) => <span className="font-medium">{inv.code}</span> },
    { key: "customer", header: "Cliente", render: (inv) => inv.customerName },
    { key: "order", header: "Orden", render: (inv) => <span className="text-muted-foreground">{inv.orderCode}</span> },
    { key: "issued", header: "Emisión", render: (inv) => fmtDate(inv.issuedAt) },
    { key: "due", header: "Vencimiento", render: (inv) => fmtDate(inv.dueDate) },
    { key: "total", header: "Total", render: (inv) => fmt(inv.total) },
    { key: "status", header: "Estado", render: (inv) => <StatusBadge status={inv.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Facturación" subtitle="Facturas emitidas a clientes" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Stat label="Total facturado" value={fmt(totals.facturado)} />
        <Stat label="Pendiente de pago" value={fmt(totals.pendiente)} className="text-amber-500" />
        <Stat label="Vencido" value={fmt(totals.vencido)} className="text-red-500" />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por código o cliente…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={status} onValueChange={(v) => setStatus(v as InvoiceStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={invoices} onRowClick={(inv) => navigate(`/invoices/${inv.id}`)}
        empty={isLoading ? "Cargando…" : "Sin facturas"} />
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${className ?? ""}`}>{value}</p>
    </Card>
  );
}
