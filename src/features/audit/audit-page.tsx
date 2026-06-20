import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAudit } from "@/lib/api/hooks";
import type { AuditEntry } from "@/mocks/types";

const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("es-CL");

export function AuditPage() {
  const { data: entries = [], isLoading } = useAudit();
  const [user, setUser] = useState("all");
  const [q, setQ] = useState("");

  const users = useMemo(() => Array.from(new Set(entries.map((e) => e.user))), [entries]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries.filter((e) =>
      (user === "all" || e.user === user) &&
      (needle === "" || e.module.toLowerCase().includes(needle) || e.action.toLowerCase().includes(needle) || e.detail.toLowerCase().includes(needle)),
    );
  }, [entries, user, q]);

  const cols: Column<AuditEntry>[] = [
    { key: "ts", header: "Fecha/Hora", render: (e) => fmtDateTime(e.timestamp) },
    { key: "user", header: "Usuario", render: (e) => <span className="font-medium">{e.user}</span> },
    { key: "action", header: "Acción", render: (e) => e.action },
    { key: "module", header: "Módulo", render: (e) => e.module },
    { key: "detail", header: "Detalle", render: (e) => <span className="text-muted-foreground">{e.detail}</span> },
  ];

  return (
    <div>
      <PageHeader title="Auditoría" subtitle="Historial de acciones del sistema" />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por módulo, acción o detalle…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={user} onValueChange={setUser}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los usuarios</SelectItem>
            {users.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} empty={isLoading ? "Cargando…" : "Sin registros"} pageSize={10} noun="registros" />
    </div>
  );
}
