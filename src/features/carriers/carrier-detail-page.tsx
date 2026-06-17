import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Star } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCarrier } from "@/lib/api/hooks";

export function CarrierDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: carrier, isLoading } = useCarrier(id);

  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!carrier) return <p className="text-muted-foreground">Transportista no encontrado.</p>;

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/carriers")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={carrier.name} subtitle={`RUT ${carrier.rut}`} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Datos de contacto</h3>
          <Spec label="Contacto" value={carrier.contact} />
          <Spec label="Email" value={carrier.email} />
          <Spec label="Teléfono" value={carrier.phone} />
          <Spec label="Ciudad" value={carrier.city} />
        </Card>
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Operación</h3>
          <Spec label="Flota" value={`${carrier.vehicles} vehículos`} />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Rating</span>
            <span className="flex items-center gap-1 font-medium"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{carrier.rating.toFixed(1)} / 5</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span><span className="font-medium text-right">{value}</span>
    </div>
  );
}
