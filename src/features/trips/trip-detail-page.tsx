import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { MapView } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTrip } from "@/lib/api/hooks";
import { routes } from "@/mocks/routes-geo";

export function TripDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id);
  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  if (!trip) return <p className="text-muted-foreground">Viaje no encontrado.</p>;
  const route = routes.find((r) => r.id === trip.routeId) ?? routes[0];

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/trips")} className="mb-2"><ArrowLeft className="h-4 w-4 mr-1" />Volver</Button>
      <PageHeader title={trip.code} subtitle={`${trip.vehiclePlate} · ${trip.driverName}`} action={<StatusBadge status={trip.status} />} />
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-1 space-y-2">
          <h3 className="font-semibold text-sm">Paradas</h3>
          {trip.stops.map((s) => (
            <div key={s.id} className="border-l-2 border-primary pl-3 py-1 text-sm">
              <p className="font-medium capitalize">{s.type}</p>
              <p className="text-muted-foreground">{s.address}, {s.city}</p>
            </div>
          ))}
          <p className="text-sm pt-2">Progreso: <strong>{trip.progress}%</strong></p>
          <p className="text-sm">ETA: <strong>{trip.status === "completado" ? "—" : `${trip.etaMinutes} min`}</strong></p>
        </Card>
        <Card className="lg:col-span-2 overflow-hidden h-96">
          <MapView
            polylines={[{ id: route.id, path: route.path }]}
            markers={trip.stops.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.type, sublabel: s.city }))}
            center={route.path[Math.floor(route.path.length / 2)]} zoom={6}
          />
        </Card>
      </div>
    </div>
  );
}
