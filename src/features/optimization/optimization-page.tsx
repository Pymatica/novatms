import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, RotateCcw } from "lucide-react";
import { depot, deliveryStops, type DeliveryPoint } from "@/mocks/delivery-scenario";
import { pathDistanceKm, nearestNeighborOrder, type LatLng } from "@/lib/geo";

const km = (n: number) => `${n.toFixed(1)} km`;

function fullPath(stops: DeliveryPoint[]): LatLng[] {
  return [depot.coord, ...stops.map((s) => s.coord), depot.coord];
}

export function OptimizationPage() {
  const [optimized, setOptimized] = useState(false);

  const originalKm = useMemo(() => pathDistanceKm(fullPath(deliveryStops)), []);
  const optimizedStops = useMemo(() => {
    const order = nearestNeighborOrder(depot.coord, deliveryStops.map((s) => s.coord));
    return order.map((i) => deliveryStops[i]);
  }, []);
  const optimizedKm = useMemo(() => pathDistanceKm(fullPath(optimizedStops)), [optimizedStops]);
  const savingPct = ((originalKm - optimizedKm) / originalKm) * 100;

  const activeStops = optimized ? optimizedStops : deliveryStops;
  const activeKm = optimized ? optimizedKm : originalKm;

  const markers: MapMarker[] = [
    { id: depot.id, lat: depot.coord[0], lng: depot.coord[1], label: "Depósito", sublabel: depot.name },
    ...activeStops.map((s, i) => ({ id: s.id, lat: s.coord[0], lng: s.coord[1], label: `${i + 1}. ${s.name}`, sublabel: "Entrega" })),
  ];
  const polylines: MapPolyline[] = [
    { id: "route", path: fullPath(activeStops), color: optimized ? "#3b82f6" : "#94a3b8" },
  ];

  return (
    <div>
      <PageHeader title="Optimización de Rutas" subtitle="Reordena las paradas para minimizar la distancia (vecino más cercano)" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Stat label="Distancia original" value={km(originalKm)} />
        <Stat label={optimized ? "Distancia optimizada" : "Distancia actual"} value={km(activeKm)} className={optimized ? "text-green-600" : ""} />
        <Stat label="Ahorro potencial" value={`${savingPct.toFixed(1)}%`} className="text-green-600" />
      </div>
      <div className="flex gap-3 mb-4">
        <Button onClick={() => setOptimized(true)} disabled={optimized}><Zap className="h-4 w-4 mr-1" />Optimizar ruta</Button>
        <Button variant="outline" onClick={() => setOptimized(false)} disabled={!optimized}><RotateCcw className="h-4 w-4 mr-1" />Ver original</Button>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="overflow-hidden h-[28rem] lg:col-span-2">
          <MapView markers={markers} polylines={polylines} center={[-33.49, -70.66]} zoom={11} />
        </Card>
        <Card className="p-4 max-h-[28rem] overflow-y-auto">
          <h3 className="font-semibold text-sm mb-3">Secuencia {optimized ? "optimizada" : "original"}</h3>
          <ol className="space-y-2">
            <li className="text-sm text-muted-foreground">🏭 {depot.name}</li>
            {activeStops.map((s, i) => (
              <li key={s.id} className="text-sm flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground grid place-items-center text-xs">{i + 1}</span>
                {s.name}
              </li>
            ))}
            <li className="text-sm text-muted-foreground">🏭 {depot.name} (retorno)</li>
          </ol>
        </Card>
      </div>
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
