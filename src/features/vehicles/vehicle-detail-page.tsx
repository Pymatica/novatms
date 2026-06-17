import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVehicle, useTrips } from "@/lib/api/hooks";
import { company } from "@/mocks/company";
import type { Trip } from "@/mocks/types";

const branchName = (id: string) => company.branches.find((b) => b.id === id)?.name ?? id;

export function VehicleDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: vehicle, isLoading } = useVehicle(id);
  const { data: trips = [] } = useTrips();

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!vehicle) return <p className="text-muted-foreground">Vehículo no encontrado.</p>;

  const assigned = trips.filter((t) => t.vehicleId === vehicle.id);
  const tripCols: Column<Trip>[] = [
    { key: "code", header: "Viaje", render: (t) => <span className="font-medium">{t.code}</span> },
    { key: "driver", header: "Conductor", render: (t) => t.driverName },
    { key: "eta", header: "ETA", render: (t) => t.status === "completado" ? "—" : `${t.etaMinutes} min` },
    { key: "status", header: "Estado", render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/vehicles")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={vehicle.plate} subtitle={`${vehicle.brand} ${vehicle.model}`} action={<StatusBadge status={vehicle.status} />} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Especificaciones</h3>
          <Spec label="Tipo" value={vehicle.type} />
          <Spec label="Marca" value={vehicle.brand} />
          <Spec label="Modelo" value={vehicle.model} />
          <Spec label="Año" value={String(vehicle.year)} />
          <Spec label="Capacidad" value={`${vehicle.capacityKg.toLocaleString("es-CL")} kg`} />
          <Spec label="Sucursal" value={branchName(vehicle.branchId)} />
        </Card>
        <div className="lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Viajes asignados</h3>
          <DataTable columns={tripCols} rows={assigned} onRowClick={(t) => navigate(`/trips/${t.id}`)}
            empty="Sin viajes asignados" />
        </div>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span><span className="font-medium">{value}</span>
    </div>
  );
}
