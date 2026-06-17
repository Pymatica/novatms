import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { useTrips } from "@/lib/api/hooks";
import type { Trip } from "@/mocks/types";

export function TripsListPage() {
  const navigate = useNavigate();
  const { data: trips = [], isLoading } = useTrips();
  const cols: Column<Trip>[] = [
    { key: "code", header: "Viaje", render: (t) => <span className="font-medium">{t.code}</span> },
    { key: "vehicle", header: "Vehículo", render: (t) => t.vehiclePlate },
    { key: "driver", header: "Conductor", render: (t) => t.driverName },
    { key: "progress", header: "Progreso", render: (t) => (
      <div className="flex items-center gap-2 w-32">
        <div className="flex-1 h-2 rounded bg-muted overflow-hidden"><div className="h-full bg-primary" style={{ width: `${t.progress}%` }} /></div>
        <span className="text-xs text-muted-foreground">{t.progress}%</span>
      </div>
    )},
    { key: "eta", header: "ETA", render: (t) => t.status === "completado" ? "—" : `${t.etaMinutes} min` },
    { key: "status", header: "Estado", render: (t) => <StatusBadge status={t.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Viajes" subtitle="Viajes programados y en curso" />
      <DataTable columns={cols} rows={trips} onRowClick={(t) => navigate(`/trips/${t.id}`)} empty={isLoading ? "Cargando…" : "Sin viajes"} />
    </div>
  );
}
