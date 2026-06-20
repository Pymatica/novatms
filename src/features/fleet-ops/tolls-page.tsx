import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { useTolls } from "@/lib/api/hooks";
import type { TollPassage } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

export function TollsPage() {
  const navigate = useNavigate();
  const { data: passages = [], isLoading } = useTolls();

  const stats = useMemo(() => {
    const total = passages.reduce((s, p) => s + p.amount, 0);
    return { total, pasos: passages.length, prom: passages.length ? Math.round(total / passages.length) : 0 };
  }, [passages]);

  const cols: Column<TollPassage>[] = [
    { key: "plate", header: "Patente", render: (p) => <span className="font-medium text-primary">{p.plate}</span> },
    { key: "toll", header: "Peaje", render: (p) => p.tollName },
    { key: "date", header: "Fecha", render: (p) => fmtDate(p.date) },
    { key: "amount", header: "Monto", render: (p) => fmt(p.amount) },
  ];

  return (
    <div>
      <PageHeader title="Peajes" subtitle="Registro de pasos por peaje" />
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat label="Total gastado" value={fmt(stats.total)} />
        <Stat label="N° de pasos" value={String(stats.pasos)} />
        <Stat label="Monto promedio" value={fmt(stats.prom)} />
      </div>
      <DataTable columns={cols} rows={passages} onRowClick={(p) => navigate(`/vehicles/${p.vehicleId}`)}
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
