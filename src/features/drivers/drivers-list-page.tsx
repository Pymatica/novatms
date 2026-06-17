import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDrivers } from "@/lib/api/hooks";
import { company } from "@/mocks/company";
import type { Driver } from "@/mocks/types";

const branchName = (id: string) => company.branches.find((b) => b.id === id)?.name ?? id;
type DriverStatus = Driver["status"];

const STATUSES: { value: DriverStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "disponible", label: "Disponible" },
  { value: "en_ruta", label: "En ruta" },
  { value: "descanso", label: "Descanso" },
];

export function DriversListPage() {
  const navigate = useNavigate();
  const { data: drivers = [], isLoading } = useDrivers();
  const [status, setStatus] = useState<DriverStatus | "all">("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return drivers.filter((d) =>
      (status === "all" || d.status === status) &&
      (needle === "" || d.name.toLowerCase().includes(needle) || d.rut.toLowerCase().includes(needle)),
    );
  }, [drivers, status, q]);

  const cols: Column<Driver>[] = [
    { key: "name", header: "Nombre", render: (d) => <span className="font-medium">{d.name}</span> },
    { key: "rut", header: "RUT", render: (d) => d.rut },
    { key: "license", header: "Licencia", render: (d) => d.license },
    { key: "phone", header: "Teléfono", render: (d) => d.phone },
    { key: "branch", header: "Sucursal", render: (d) => branchName(d.branchId) },
    { key: "status", header: "Estado", render: (d) => <StatusBadge status={d.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Conductores" subtitle="Dotación de conductores" />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por nombre o RUT…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={status} onValueChange={(v) => setStatus(v as DriverStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(d) => navigate(`/drivers/${d.id}`)}
        empty={isLoading ? "Cargando…" : "Sin conductores"} />
    </div>
  );
}
