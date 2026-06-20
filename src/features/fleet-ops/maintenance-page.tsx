import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMaintenance } from "@/lib/api/hooks";
import type { MaintenanceRecord, MaintenanceStatus } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

const STATUSES: { value: MaintenanceStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "programado", label: "Programado" },
  { value: "en_proceso", label: "En proceso" },
  { value: "completado", label: "Completado" },
];

export function MaintenancePage() {
  const navigate = useNavigate();
  const { data: records = [], isLoading } = useMaintenance();
  const [status, setStatus] = useState<MaintenanceStatus | "all">("all");

  const rows = useMemo(() => records.filter((r) => status === "all" || r.status === status), [records, status]);
  const stats = useMemo(() => ({
    programado: records.filter((r) => r.status === "programado").length,
    en_proceso: records.filter((r) => r.status === "en_proceso").length,
    completado: records.filter((r) => r.status === "completado").length,
    costo: records.reduce((s, r) => s + r.cost, 0),
  }), [records]);

  const cols: Column<MaintenanceRecord>[] = [
    { key: "plate", header: "Patente", render: (r) => <span className="font-medium text-primary">{r.plate}</span> },
    { key: "type", header: "Tipo", render: (r) => <span className="capitalize">{r.type}</span> },
    { key: "desc", header: "Descripción", render: (r) => r.description },
    { key: "date", header: "Fecha", render: (r) => fmtDate(r.date) },
    { key: "odo", header: "Odómetro", render: (r) => `${r.odometerKm.toLocaleString("es-CL")} km` },
    { key: "cost", header: "Costo", render: (r) => fmt(r.cost) },
    { key: "status", header: "Estado", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Mantenimiento" subtitle="Órdenes de mantenimiento de la flota" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label="Programados" value={String(stats.programado)} className="text-muted-foreground" />
        <Stat label="En proceso" value={String(stats.en_proceso)} className="text-blue-600" />
        <Stat label="Completados" value={String(stats.completado)} className="text-green-600" />
        <Stat label="Costo total" value={fmt(stats.costo)} />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={status} onValueChange={(v) => setStatus(v as MaintenanceStatus | "all")}>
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
