import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Input } from "@/components/ui/input";
import { Star } from "lucide-react";
import { useCarriers } from "@/lib/api/hooks";
import type { Carrier } from "@/mocks/types";

export function CarriersListPage() {
  const navigate = useNavigate();
  const { data: carriers = [], isLoading } = useCarriers();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return carriers;
    return carriers.filter((c) =>
      c.name.toLowerCase().includes(needle) || c.rut.toLowerCase().includes(needle) || c.city.toLowerCase().includes(needle),
    );
  }, [carriers, q]);

  const cols: Column<Carrier>[] = [
    { key: "name", header: "Transportista", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "rut", header: "RUT", render: (c) => c.rut },
    { key: "city", header: "Ciudad", render: (c) => c.city },
    { key: "contact", header: "Contacto", render: (c) => c.contact },
    { key: "vehicles", header: "Flota", render: (c) => `${c.vehicles} veh.` },
    { key: "rating", header: "Rating", render: (c) => (
      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{c.rating.toFixed(1)}</span>
    )},
  ];

  return (
    <div>
      <PageHeader title="Transportistas" subtitle="Red de transportistas externos" />
      <div className="flex flex-wrap gap-3 mb-4">
        <Input placeholder="Buscar por nombre, RUT o ciudad…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={(c) => navigate(`/carriers/${c.id}`)}
        empty={isLoading ? "Cargando…" : "Sin transportistas"} />
    </div>
  );
}
