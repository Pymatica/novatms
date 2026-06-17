import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRates } from "@/lib/api/hooks";
import type { Rate } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;

export function RatesListPage() {
  const navigate = useNavigate();
  const { data: rates = [], isLoading } = useRates();
  const [vtype, setVtype] = useState("all");
  const [q, setQ] = useState("");

  const vtypes = useMemo(() => Array.from(new Set(rates.map((r) => r.vehicleType))), [rates]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rates.filter((r) =>
      (vtype === "all" || r.vehicleType === vtype) &&
      (needle === "" || r.code.toLowerCase().includes(needle) || `${r.origin} ${r.destination}`.toLowerCase().includes(needle)),
    );
  }, [rates, vtype, q]);

  const cols: Column<Rate>[] = [
    { key: "code", header: "Código", render: (r) => <span className="font-medium">{r.code}</span> },
    { key: "lane", header: "Ruta", render: (r) => `${r.origin} → ${r.destination}` },
    { key: "vtype", header: "Tipo vehículo", render: (r) => r.vehicleType },
    { key: "ppk", header: "$/km", render: (r) => fmt(r.pricePerKm) },
    { key: "base", header: "Tarifa base", render: (r) => fmt(r.baseFee) },
    { key: "min", header: "Mínimo", render: (r) => fmt(r.minCharge) },
    { key: "status", header: "Estado", render: (r) => <StatusBadge status={r.active ? "activa" : "inactiva"} /> },
  ];

  return (
    <div>
      <PageHeader title="Tarifas" subtitle="Tarifario por ruta y tipo de vehículo" />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por código o ruta…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={vtype} onValueChange={setVtype}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {vtypes.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(r) => navigate(`/rates/${r.id}`)}
        empty={isLoading ? "Cargando…" : "Sin tarifas"} />
    </div>
  );
}
