import { PageHeader } from "@/components/shared/page-header";
import { MapView } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Truck } from "lucide-react";
import { routes } from "@/mocks/routes-geo";
import { useLivePositions } from "./use-live-positions";

export function TrackingPage() {
  const positions = useLivePositions();
  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      <PageHeader title="Tracking GPS" subtitle={`${positions.length} vehículos en ruta`} />
      <div className="grid lg:grid-cols-4 gap-4 flex-1 min-h-0">
        <Card className="overflow-hidden lg:col-span-3">
          <MapView
            polylines={routes.map((r) => ({ id: r.id, path: r.path, color: "#94a3b8" }))}
            markers={positions.map((p) => ({ id: p.vehicleId, lat: p.lat, lng: p.lng, label: p.plate, sublabel: `${Math.round(p.speedKmh)} km/h` }))}
          />
        </Card>
        <Card className="p-3 overflow-y-auto">
          <h3 className="font-semibold text-sm mb-3">Vehículos activos</h3>
          <div className="space-y-2">
            {positions.map((p) => (
              <div key={p.vehicleId} className="flex items-center gap-2 text-sm p-2 rounded hover:bg-accent/50">
                <Truck className="h-4 w-4 text-primary" />
                <div className="flex-1"><p className="font-medium">{p.plate}</p><p className="text-xs text-muted-foreground">{Math.round(p.speedKmh)} km/h</p></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
