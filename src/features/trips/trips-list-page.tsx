import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useTrips } from "@/lib/api/hooks";
import type { Trip, TripStatus } from "@/mocks/types";
import { cn } from "@/lib/utils";

const TABS: { value: TripStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "programado", label: "Programados" },
  { value: "en_curso", label: "En curso" },
  { value: "retrasado", label: "Retrasados" },
  { value: "completado", label: "Completados" },
];

export function TripsListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<TripStatus | "all">("all");
  const [q, setQ] = useState("");
  const { data: trips = [], isLoading } = useTrips({ status: status === "all" ? undefined : status, q: q || undefined });

  const all = useTrips().data ?? [];
  const enCurso = all.filter((t) => t.status === "en_curso").length;
  const retrasados = all.filter((t) => t.status === "retrasado").length;
  const completados = all.filter((t) => t.status === "completado").length;

  const cols: Column<Trip>[] = [
    { key: "code", header: "Viaje", render: (t) => <span className="font-medium">{t.code}</span> },
    { key: "order", header: "Orden", render: (t) => (
      <Link to={`/orders/${t.orderId}`} className="text-primary hover:underline text-xs" onClick={(e) => e.stopPropagation()}>
        {t.orderId.toUpperCase().replace("O", "OT-2026-").padEnd(12)}
      </Link>
    )},
    { key: "vehicle", header: "Vehículo", render: (t) => t.vehiclePlate },
    { key: "driver", header: "Conductor", render: (t) => t.driverName },
    { key: "progress", header: "Progreso", render: (t) => (
      <div className="flex items-center gap-2 w-36">
        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${t.progress}%` }} />
        </div>
        <span className="text-xs text-muted-foreground w-8 text-right">{t.progress}%</span>
      </div>
    )},
    { key: "distance", header: "Distancia", render: (t) => `${t.distanceKm} km` },
    { key: "eta", header: "ETA", render: (t) => t.status === "completado" ? "—" : t.etaMinutes > 60 ? `${Math.round(t.etaMinutes / 60)}h ${t.etaMinutes % 60}m` : `${t.etaMinutes} min` },
    { key: "status", header: "Estado", render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Viajes" subtitle="Seguimiento de viajes programados y en curso" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total viajes" value={String(all.length)} />
        <KpiCard label="En curso" value={String(enCurso)} color="text-amber-600" />
        <KpiCard label="Retrasados" value={String(retrasados)} color="text-red-600" />
        <KpiCard label="Completados" value={String(completados)} color="text-green-600" />
      </div>

      {/* Tabs de estado */}
      <div className="flex gap-1 mb-4 border-b">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatus(tab.value)}
            className={cn(
              "px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
              status === tab.value
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Búsqueda */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por código, patente o conductor…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <DataTable
        columns={cols}
        rows={trips}
        onRowClick={(t) => navigate(`/trips/${t.id}`)}
        empty={isLoading ? "Cargando…" : "Sin viajes"}
        pageSize={10}
        noun="viajes"
      />
    </div>
  );
}

function KpiCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-2xl font-bold mt-0.5", color)}>{value}</p>
    </Card>
  );
}
