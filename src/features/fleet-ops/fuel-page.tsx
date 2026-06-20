import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { useFuelLoads } from "@/lib/api/hooks";
import type { FuelLoad } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

export function FuelPage() {
  const navigate = useNavigate();
  const { data: loads = [], isLoading } = useFuelLoads();

  const stats = useMemo(() => {
    const litros = loads.reduce((s, l) => s + l.liters, 0);
    const total = loads.reduce((s, l) => s + l.total, 0);
    return { litros, total, cargas: loads.length, prom: litros ? Math.round(total / litros) : 0 };
  }, [loads]);

  const cols: Column<FuelLoad>[] = [
    { key: "plate", header: "Patente", render: (l) => <span className="font-medium text-primary">{l.plate}</span> },
    { key: "date", header: "Fecha", render: (l) => fmtDate(l.date) },
    { key: "station", header: "Estación", render: (l) => l.station },
    { key: "liters", header: "Litros", render: (l) => `${l.liters.toLocaleString("es-CL")} L` },
    { key: "cpl", header: "$/L", render: (l) => fmt(l.costPerLiter) },
    { key: "total", header: "Total", render: (l) => fmt(l.total) },
    { key: "odo", header: "Odómetro", render: (l) => `${l.odometerKm.toLocaleString("es-CL")} km` },
  ];

  return (
    <div>
      <PageHeader title="Combustible" subtitle="Registro de cargas de combustible" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label="Litros totales" value={`${stats.litros.toLocaleString("es-CL")} L`} />
        <Stat label="Costo total" value={fmt(stats.total)} />
        <Stat label="N° de cargas" value={String(stats.cargas)} />
        <Stat label="Costo/litro prom." value={fmt(stats.prom)} />
      </div>
      <DataTable columns={cols} rows={loads} onRowClick={(l) => navigate(`/vehicles/${l.vehicleId}`)}
        empty={isLoading ? "Cargando…" : "Sin registros"} pageSize={10} noun="registros" />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </Card>
  );
}
