import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTires } from "@/lib/api/hooks";
import type { TireRecord, TireStatus } from "@/mocks/types";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

const STATUSES: { value: TireStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "ok", label: "OK" },
  { value: "desgaste", label: "Desgaste" },
  { value: "cambiar", label: "Cambiar" },
];

export function TiresPage() {
  const navigate = useNavigate();
  const { data: records = [], isLoading } = useTires();
  const [status, setStatus] = useState<TireStatus | "all">("all");

  const rows = useMemo(() => records.filter((r) => status === "all" || r.status === status), [records, status]);
  const stats = useMemo(() => ({
    ok: records.filter((r) => r.status === "ok").length,
    desgaste: records.filter((r) => r.status === "desgaste").length,
    cambiar: records.filter((r) => r.status === "cambiar").length,
  }), [records]);

  const cols: Column<TireRecord>[] = [
    { key: "plate", header: "Patente", render: (r) => <span className="font-medium text-primary">{r.plate}</span> },
    { key: "pos", header: "Posición", render: (r) => r.position },
    { key: "brand", header: "Marca", render: (r) => r.brand },
    { key: "installed", header: "Instalado", render: (r) => fmtDate(r.installedAt) },
    { key: "tread", header: "Banda", render: (r) => `${r.treadMm} mm` },
    { key: "status", header: "Estado", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Neumáticos" subtitle="Estado y control de neumáticos" />
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat label="OK" value={String(stats.ok)} className="text-green-600" />
        <Stat label="Desgaste" value={String(stats.desgaste)} className="text-amber-500" />
        <Stat label="Por cambiar" value={String(stats.cambiar)} className="text-red-500" />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={status} onValueChange={(v) => setStatus(v as TireStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(r) => navigate(`/vehicles/${r.vehicleId}`)}
        empty={isLoading ? "Cargando…" : "Sin registros"} pageSize={10} noun="registros" />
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
