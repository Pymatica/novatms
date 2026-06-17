import { PageHeader } from "@/components/shared/page-header";
import { MapView } from "@/components/shared/map-view";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { useTrips, useIncidents, useKpis } from "@/lib/api/hooks";
import { useLivePositions } from "@/features/tracking/use-live-positions";
import { routes } from "@/mocks/routes-geo";

export function ControlTowerPage() {
  const { data: trips = [] } = useTrips();
  const { data: incidents = [] } = useIncidents();
  const { data: kpis = [] } = useKpis();
  const positions = useLivePositions();

  const counts = {
    en_curso: trips.filter((t) => t.status === "en_curso").length,
    retrasado: trips.filter((t) => t.status === "retrasado").length,
    completado: trips.filter((t) => t.status === "completado").length,
  };
  const otif = kpis.find((k) => k.id === "otif");

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      <PageHeader title="Torre de Control" subtitle="Centro de mando de operaciones" />
      <div className="grid grid-cols-3 gap-4 mb-4">
        <Card className="p-4"><p className="text-xs uppercase text-muted-foreground">En curso</p><p className="text-3xl font-bold text-amber-500">{counts.en_curso}</p></Card>
        <Card className="p-4"><p className="text-xs uppercase text-muted-foreground">Retrasados</p><p className="text-3xl font-bold text-red-500">{counts.retrasado}</p></Card>
        <Card className="p-4"><p className="text-xs uppercase text-muted-foreground">Completados</p><p className="text-3xl font-bold text-green-500">{counts.completado}</p></Card>
      </div>
      <div className="grid lg:grid-cols-3 gap-4 flex-1 min-h-0">
        <Card className="overflow-hidden lg:col-span-2">
          <MapView
            polylines={routes.map((r) => ({ id: r.id, path: r.path, color: "#94a3b8" }))}
            markers={positions.map((p) => ({ id: p.vehicleId, lat: p.lat, lng: p.lng, label: p.plate, sublabel: `${Math.round(p.speedKmh)} km/h` }))}
          />
        </Card>
        <Card className="p-3 overflow-y-auto">
          <h3 className="font-semibold text-sm mb-3">Incidencias activas</h3>
          <div className="space-y-3">
            {incidents.filter((i) => !i.resolved).map((i) => (
              <div key={i.id} className="text-sm border-b pb-2">
                <div className="flex items-center justify-between"><span className="font-medium">{i.type}</span><StatusBadge status={i.severity} /></div>
                <p className="text-xs text-muted-foreground mt-1">{i.description}</p>
              </div>
            ))}
            {otif && <p className="text-sm pt-2">OTIF global: <strong>{otif.value}%</strong></p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
