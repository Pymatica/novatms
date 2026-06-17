import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useContract, useRates } from "@/lib/api/hooks";
import type { Rate } from "@/mocks/types";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;

export function ContractDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: contract, isLoading } = useContract(id);
  const { data: rates = [] } = useRates();

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!contract) return <p className="text-muted-foreground">Contrato no encontrado.</p>;

  const partyPath = contract.partyType === "cliente" ? `/customers/${contract.partyId}` : `/carriers/${contract.partyId}`;
  const linkedRates = rates.filter((r) => contract.rateIds.includes(r.id));
  const rateCols: Column<Rate>[] = [
    { key: "code", header: "Código", render: (r) => <span className="font-medium">{r.code}</span> },
    { key: "lane", header: "Ruta", render: (r) => `${r.origin} → ${r.destination}` },
    { key: "vtype", header: "Tipo", render: (r) => r.vehicleType },
    { key: "ppk", header: "$/km", render: (r) => fmt(r.pricePerKm) },
  ];

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/contracts")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={contract.code} subtitle={`${contract.partyName} · ${contract.partyType}`} action={<StatusBadge status={contract.status} />} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Términos</h3>
          <Row label="Inicio" value={contract.startDate} />
          <Row label="Término" value={contract.endDate} />
          <Row label="Valor anual" value={fmt(contract.annualValue)} />
          <Separator />
          <button onClick={() => navigate(partyPath)}
            className="flex items-center gap-2 text-sm text-primary hover:underline pt-1">
            <ExternalLink className="h-4 w-4" />Ver {contract.partyType}: {contract.partyName}
          </button>
        </Card>
        <div className="lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Tarifas asociadas</h3>
          <DataTable columns={rateCols} rows={linkedRates} onRowClick={(r) => navigate(`/rates/${r.id}`)}
            empty="Sin tarifas asociadas" />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span><span className="font-medium text-right">{value}</span>
    </div>
  );
}
