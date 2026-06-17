import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIncidents, useTrips } from "@/lib/api/hooks";
import type { Incident, IncidentSeverity } from "@/mocks/types";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

const SEVERITIES: { value: IncidentSeverity | "all"; label: string }[] = [
  { value: "all", label: "Todas las severidades" },
  { value: "baja", label: "Baja" }, { value: "media", label: "Media" },
  { value: "alta", label: "Alta" }, { value: "critica", label: "Crítica" },
];
const STATES = [
  { value: "all", label: "Todos los estados" },
  { value: "abierta", label: "Abiertas" },
  { value: "resuelta", label: "Resueltas" },
];

export function IncidentsPage() {
  const navigate = useNavigate();
  const { data: incidents = [], isLoading } = useIncidents();
  const { data: trips = [] } = useTrips();
  const [severity, setSeverity] = useState<IncidentSeverity | "all">("all");
  const [state, setState] = useState("all");

  const tripCode = (tripId: string) => trips.find((t) => t.id === tripId)?.code ?? tripId;

  const rows = useMemo(() => incidents.filter((i) =>
    (severity === "all" || i.severity === severity) &&
    (state === "all" || (state === "abierta" ? !i.resolved : i.resolved)),
  ), [incidents, severity, state]);

  const stats = useMemo(() => ({
    total: incidents.length,
    abiertas: incidents.filter((i) => !i.resolved).length,
    criticas: incidents.filter((i) => i.severity === "critica" && !i.resolved).length,
    resueltas: incidents.filter((i) => i.resolved).length,
  }), [incidents]);

  const cols: Column<Incident>[] = [
    { key: "type", header: "Tipo", render: (i) => <span className="font-medium">{i.type}</span> },
    { key: "severity", header: "Severidad", render: (i) => <StatusBadge status={i.severity} /> },
    { key: "trip", header: "Viaje", render: (i) => <span className="text-primary">{tripCode(i.tripId)}</span> },
    { key: "desc", header: "Descripción", render: (i) => <span className="text-muted-foreground">{i.description}</span> },
    { key: "date", header: "Fecha", render: (i) => fmtDate(i.createdAt) },
    { key: "state", header: "Estado", render: (i) => <StatusBadge status={i.resolved ? "resuelta" : "abierta"} /> },
  ];

  return (
    <div>
      <PageHeader title="Incidencias" subtitle="Gestión de incidencias operativas" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label="Total" value={String(stats.total)} />
        <Stat label="Abiertas" value={String(stats.abiertas)} className="text-amber-500" />
        <Stat label="Críticas abiertas" value={String(stats.criticas)} className="text-red-500" />
        <Stat label="Resueltas" value={String(stats.resueltas)} className="text-green-600" />
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity | "all")}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{STATES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(i) => navigate(`/trips/${i.tripId}`)}
        empty={isLoading ? "Cargando…" : "Sin incidencias"} />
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
