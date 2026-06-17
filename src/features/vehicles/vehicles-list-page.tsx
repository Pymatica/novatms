import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useVehicles } from "@/lib/api/hooks";
import { company } from "@/mocks/company";
import type { Vehicle, VehicleStatus } from "@/mocks/types";

const branchName = (id: string) => company.branches.find((b) => b.id === id)?.name ?? id;

const STATUSES: { value: VehicleStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "disponible", label: "Disponible" },
  { value: "en_ruta", label: "En ruta" },
  { value: "mantenimiento", label: "Mantenimiento" },
];

export function VehiclesListPage() {
  const navigate = useNavigate();
  const { data: vehicles = [], isLoading } = useVehicles();
  const [status, setStatus] = useState<VehicleStatus | "all">("all");
  const [branch, setBranch] = useState<string>("all");
  const [q, setQ] = useState("");

  const stats = useMemo(() => ({
    total: vehicles.length,
    disponible: vehicles.filter((v) => v.status === "disponible").length,
    en_ruta: vehicles.filter((v) => v.status === "en_ruta").length,
    mantenimiento: vehicles.filter((v) => v.status === "mantenimiento").length,
  }), [vehicles]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return vehicles.filter((v) =>
      (status === "all" || v.status === status) &&
      (branch === "all" || v.branchId === branch) &&
      (needle === "" || v.plate.toLowerCase().includes(needle) || v.brand.toLowerCase().includes(needle) || v.model.toLowerCase().includes(needle)),
    );
  }, [vehicles, status, branch, q]);

  const cols: Column<Vehicle>[] = [
    { key: "plate", header: "Patente", render: (v) => <span className="font-medium">{v.plate}</span> },
    { key: "type", header: "Tipo", render: (v) => v.type },
    { key: "model", header: "Marca / Modelo", render: (v) => `${v.brand} ${v.model}` },
    { key: "year", header: "Año", render: (v) => v.year },
    { key: "capacity", header: "Capacidad", render: (v) => `${v.capacityKg.toLocaleString("es-CL")} kg` },
    { key: "branch", header: "Sucursal", render: (v) => branchName(v.branchId) },
    { key: "status", header: "Estado", render: (v) => <StatusBadge status={v.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Vehículos / Flota" subtitle="Gestión de la flota y su disponibilidad" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label="Total" value={stats.total} className="text-foreground" />
        <Stat label="Disponibles" value={stats.disponible} className="text-green-600" />
        <Stat label="En ruta" value={stats.en_ruta} className="text-amber-500" />
        <Stat label="Mantenimiento" value={stats.mantenimiento} className="text-red-500" />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por patente o marca…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={status} onValueChange={(v) => setStatus(v as VehicleStatus | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las sucursales</SelectItem>
            {company.branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(v) => navigate(`/vehicles/${v.id}`)}
        empty={isLoading ? "Cargando…" : "Sin vehículos"} />
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${className ?? ""}`}>{value}</p>
    </Card>
  );
}
