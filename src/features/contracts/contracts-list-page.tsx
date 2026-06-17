import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContracts } from "@/lib/api/hooks";
import type { Contract, ContractStatus } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;

const STATUSES: { value: ContractStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "vigente", label: "Vigente" }, { value: "por_vencer", label: "Por vencer" },
  { value: "vencido", label: "Vencido" }, { value: "borrador", label: "Borrador" },
];

export function ContractsListPage() {
  const navigate = useNavigate();
  const { data: contracts = [], isLoading } = useContracts();
  const [status, setStatus] = useState<ContractStatus | "all">("all");

  const rows = useMemo(() => contracts.filter((c) => status === "all" || c.status === status), [contracts, status]);
  const stats = useMemo(() => ({
    vigentes: contracts.filter((c) => c.status === "vigente").length,
    porVencer: contracts.filter((c) => c.status === "por_vencer").length,
    valor: contracts.reduce((s, c) => s + c.annualValue, 0),
  }), [contracts]);

  const cols: Column<Contract>[] = [
    { key: "code", header: "Código", render: (c) => <span className="font-medium">{c.code}</span> },
    { key: "party", header: "Contraparte", render: (c) => c.partyName },
    { key: "type", header: "Tipo", render: (c) => <span className="capitalize">{c.partyType}</span> },
    { key: "period", header: "Período", render: (c) => `${c.startDate} → ${c.endDate}` },
    { key: "value", header: "Valor anual", render: (c) => fmt(c.annualValue) },
    { key: "status", header: "Estado", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Contratos" subtitle="Acuerdos comerciales con clientes y transportistas" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Stat label="Vigentes" value={String(stats.vigentes)} className="text-green-600" />
        <Stat label="Por vencer" value={String(stats.porVencer)} className="text-amber-500" />
        <Stat label="Valor anual total" value={fmt(stats.valor)} />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={status} onValueChange={(v) => setStatus(v as ContractStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(c) => navigate(`/contracts/${c.id}`)}
        empty={isLoading ? "Cargando…" : "Sin contratos"} />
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
