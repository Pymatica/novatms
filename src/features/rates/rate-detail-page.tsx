import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRate } from "@/lib/api/hooks";

const fmt = (n: number) => `$${n.toLocaleString("es-CL")}`;

interface SampleRow { id: string; km: number; calc: number; charged: number; }

export function RateDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: rate, isLoading } = useRate(id);

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!rate) return <p className="text-muted-foreground">Tarifa no encontrada.</p>;

  const samples: SampleRow[] = [120, 250, 500].map((km) => {
    const calc = rate.baseFee + rate.pricePerKm * km;
    return { id: String(km), km, calc, charged: Math.max(calc, rate.minCharge) };
  });
  const sampleCols: Column<SampleRow>[] = [
    { key: "km", header: "Distancia", render: (s) => `${s.km} km` },
    { key: "calc", header: "Base + $/km", render: (s) => fmt(s.calc) },
    { key: "charged", header: "A cobrar (con mínimo)", render: (s) => <span className="font-medium">{fmt(s.charged)}</span> },
  ];

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/rates")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={rate.code} subtitle={`${rate.origin} → ${rate.destination} · ${rate.vehicleType}`} action={<StatusBadge status={rate.active ? "activa" : "inactiva"} />} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Condiciones</h3>
          <Row label="Precio por km" value={fmt(rate.pricePerKm)} />
          <Row label="Tarifa base" value={fmt(rate.baseFee)} />
          <Row label="Cargo mínimo" value={fmt(rate.minCharge)} />
          <Separator />
          <Row label="Vigencia" value={`${rate.validFrom} → ${rate.validTo}`} />
        </Card>
        <div className="lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Cálculo de ejemplo</h3>
          <DataTable columns={sampleCols} rows={samples} />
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
