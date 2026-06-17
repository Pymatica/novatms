import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Play, CheckCircle, AlertTriangle, RotateCcw, Loader2, MessageSquare, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useTrip, useUpdateTripStatus, useUpdateTripProgress,
  useAddTripNote, useReportTripIncident,
} from "@/lib/api/hooks";
import { routes, positionAt } from "@/mocks/routes-geo";
import type { TripStatus, IncidentSeverity } from "@/mocks/types";
import { cn } from "@/lib/utils";

const INCIDENT_TYPES = ["Retraso en ruta", "Falla mecánica", "Documento faltante", "Desvío de ruta", "Carga dañada", "Accidente de tránsito", "Problema climático", "Otro"];
const SEVERITIES: { value: IncidentSeverity; label: string }[] = [
  { value: "baja", label: "Baja" }, { value: "media", label: "Media" },
  { value: "alta", label: "Alta" }, { value: "critica", label: "Crítica" },
];

export function TripDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id);
  const updateStatus = useUpdateTripStatus();
  const updateProgress = useUpdateTripProgress();
  const addNote = useAddTripNote();
  const reportIncident = useReportTripIncident();

  // Local progress state for slider — synced optimistically
  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [incidentDialog, setIncidentDialog] = useState(false);
  const [incidentType, setIncidentType] = useState("");
  const [incidentSeverity, setIncidentSeverity] = useState<IncidentSeverity>("media");
  const [incidentDesc, setIncidentDesc] = useState("");

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!trip) return <p className="text-muted-foreground p-4">Viaje no encontrado.</p>;

  const displayProgress = localProgress ?? trip.progress;
  const route = routes.find((r) => r.id === trip.routeId) ?? routes[0];
  const [vLat, vLng] = positionAt(route, displayProgress / 100);

  const mapCenter: [number, number] = route.path[Math.floor(route.path.length / 2)];
  const markers: MapMarker[] = useMemo(() => {
    const m: MapMarker[] = [
      { id: "origin", lat: route.path[0][0], lng: route.path[0][1], label: "Origen", sublabel: trip.stops[0]?.city, type: "origin" },
      { id: "dest", lat: route.path[route.path.length - 1][0], lng: route.path[route.path.length - 1][1], label: "Destino", sublabel: trip.stops[trip.stops.length - 1]?.city, type: "destination" },
    ];
    if (trip.status === "en_curso" || trip.status === "retrasado") {
      m.push({ id: "vehicle", lat: vLat, lng: vLng, label: trip.vehiclePlate, sublabel: trip.driverName, type: "vehicle" });
    }
    return m;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vLat, vLng, trip.status]);

  const polylines: MapPolyline[] = [
    { id: "done", path: route.path.slice(0, Math.ceil(route.path.length * displayProgress / 100) + 1), color: "#3b82f6", weight: 4 },
    { id: "remaining", path: route.path.slice(Math.ceil(route.path.length * displayProgress / 100)), color: "#cbd5e1", weight: 3 },
  ];

  const isFinal = trip.status === "completado";
  const isBusy = updateStatus.isPending || addNote.isPending || reportIncident.isPending;

  const transition = async (newStatus: TripStatus, msg: string) => {
    try {
      await updateStatus.mutateAsync({ id: trip.id, status: newStatus });
      toast.success(msg);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al actualizar");
    }
  };

  const handleProgressRelease = async (value: number) => {
    try {
      await updateProgress.mutateAsync({ id: trip.id, progress: value });
    } catch { /* silent */ }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    try {
      await addNote.mutateAsync({ id: trip.id, author: "Operador", text: noteText.trim() });
      setNoteText("");
      toast.success("Nota agregada");
    } catch { toast.error("Error al agregar nota"); }
  };

  const handleReportIncident = async () => {
    if (!incidentType || !incidentDesc.trim()) return;
    try {
      await reportIncident.mutateAsync({ id: trip.id, type: incidentType, severity: incidentSeverity, description: incidentDesc.trim() });
      toast.success("Incidencia reportada");
      setIncidentDialog(false);
      setIncidentType(""); setIncidentDesc(""); setIncidentSeverity("media");
    } catch { toast.error("Error al reportar"); }
  };

  const distanceDone = Math.round(trip.distanceKm * displayProgress / 100);

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={() => navigate("/trips")} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver
      </Button>
      <PageHeader
        title={trip.code}
        subtitle={`${trip.vehiclePlate} · ${trip.driverName}`}
        action={
          <div className="flex items-center gap-2">
            {trip.incidentCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                <TriangleAlert className="h-3.5 w-3.5" />{trip.incidentCount} incidencia{trip.incidentCount > 1 ? "s" : ""}
              </span>
            )}
            <StatusBadge status={trip.status} />
          </div>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatCard label="Progreso" value={`${displayProgress}%`} sub={`${distanceDone} / ${trip.distanceKm} km`} />
        <StatCard label="ETA" value={trip.status === "completado" ? "Completado" : trip.etaMinutes > 60 ? `${Math.round(trip.etaMinutes / 60)}h ${trip.etaMinutes % 60}m` : `${trip.etaMinutes} min`} sub="tiempo estimado" />
        <StatCard label="Distancia total" value={`${trip.distanceKm} km`} sub={route.name} />
        <StatCard label="Fecha planificada" value={new Date(trip.plannedAt).toLocaleDateString("es-CL")} sub={trip.startedAt ? `Inicio: ${new Date(trip.startedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : "Sin iniciar"} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Left: Mapa + slider */}
        <div className="lg:col-span-2 space-y-3">
          <Card className="overflow-hidden h-[22rem]">
            <MapView markers={markers} polylines={polylines} center={mapCenter} zoom={7} />
          </Card>

          {/* Progress slider — solo cuando activo */}
          {(trip.status === "en_curso" || trip.status === "retrasado") && (
            <Card className="p-4">
              <div className="flex justify-between items-center mb-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Simulador de progreso GPS</Label>
                <span className="text-xs font-medium">{displayProgress}%</span>
              </div>
              <input
                type="range" min={0} max={100} step={1}
                value={displayProgress}
                onChange={(e) => setLocalProgress(Number(e.target.value))}
                onMouseUp={(e) => handleProgressRelease(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => handleProgressRelease(Number((e.target as HTMLInputElement).value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-muted accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{trip.stops[0]?.city ?? "Origen"}</span>
                <span>{trip.stops[trip.stops.length - 1]?.city ?? "Destino"}</span>
              </div>
            </Card>
          )}

          {/* Paradas */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3">Paradas</h3>
            <div className="space-y-2">
              {trip.stops.map((s, i) => (
                <div key={s.id} className="flex gap-3 text-sm">
                  <div className="flex flex-col items-center mt-1">
                    <div className={cn("h-3 w-3 rounded-full border-2", i === 0 ? "bg-green-500 border-green-500" : i === trip.stops.length - 1 ? "bg-red-500 border-red-500" : "bg-primary border-primary")} />
                    {i < trip.stops.length - 1 && <div className="w-px h-6 bg-border" />}
                  </div>
                  <div className="pb-2">
                    <p className="font-medium capitalize">{s.type}</p>
                    <p className="text-muted-foreground text-xs">{s.address}, {s.city}</p>
                    <p className="text-xs text-muted-foreground">{new Date(s.plannedAt).toLocaleString("es-CL")}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Acciones */}
          {!isFinal && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-3">Acciones</h3>
              <div className="space-y-2">
                {trip.status === "programado" && (
                  <Button className="w-full justify-start" onClick={() => transition("en_curso", "Viaje iniciado")} disabled={isBusy}>
                    {isBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}Iniciar viaje
                  </Button>
                )}
                {trip.status === "en_curso" && (
                  <>
                    <Button className="w-full justify-start" onClick={() => transition("completado", "¡Viaje completado!")} disabled={isBusy}>
                      {isBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}Completar viaje
                    </Button>
                    <Button variant="outline" className="w-full justify-start text-amber-600" onClick={() => transition("retrasado", "Viaje marcado como retrasado")} disabled={isBusy}>
                      <AlertTriangle className="h-4 w-4 mr-2" />Marcar como retrasado
                    </Button>
                  </>
                )}
                {trip.status === "retrasado" && (
                  <>
                    <Button className="w-full justify-start" onClick={() => transition("en_curso", "Viaje reanudado")} disabled={isBusy}>
                      {isBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-2" />}Reanudar viaje
                    </Button>
                    <Button className="w-full justify-start" variant="outline" onClick={() => transition("completado", "Viaje completado")} disabled={isBusy}>
                      <CheckCircle className="h-4 w-4 mr-2" />Completar igualmente
                    </Button>
                  </>
                )}
                <Button variant="destructive" className="w-full justify-start" onClick={() => setIncidentDialog(true)} disabled={isBusy}>
                  <TriangleAlert className="h-4 w-4 mr-2" />Reportar incidencia
                </Button>
              </div>
            </Card>
          )}

          {/* Vehículo + Conductor + Orden */}
          <Card className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">Recursos asignados</h3>
            <ResourceRow label="Vehículo" value={trip.vehiclePlate} href={`/vehicles/${trip.vehicleId}`} />
            <ResourceRow label="Conductor" value={trip.driverName} href={`/drivers/${trip.driverId}`} />
            <Separator />
            <ResourceRow label="Orden" value={trip.orderId} href={`/orders/${trip.orderId}`} />
          </Card>

          {/* Notas */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />Notas del viaje
            </h3>
            {trip.notes.length > 0 ? (
              <div className="space-y-2 mb-3">
                {trip.notes.map((n) => (
                  <div key={n.id} className="bg-muted/50 rounded-lg p-3 text-xs">
                    <p className="font-medium text-foreground">{n.text}</p>
                    <p className="text-muted-foreground mt-1">{n.author} · {new Date(n.timestamp).toLocaleString("es-CL")}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mb-3">Sin notas.</p>
            )}
            {!isFinal && (
              <div className="flex gap-2">
                <Input
                  placeholder="Agregar observación…" value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                  className="text-xs h-8"
                />
                <Button size="sm" onClick={handleAddNote} disabled={!noteText.trim() || addNote.isPending}>
                  {addNote.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Agregar"}
                </Button>
              </div>
            )}
          </Card>

          {/* Historial de actividad */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3">Historial</h3>
            <ol className="space-y-2">
              {[...trip.activityLog].reverse().map((entry) => (
                <li key={entry.id} className="flex gap-2 text-xs">
                  <div className="flex flex-col items-center">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div className="w-px flex-1 bg-border" />
                  </div>
                  <div className="pb-2">
                    <p className="font-medium text-foreground">{entry.action}</p>
                    <p className="text-muted-foreground">{entry.user} · {new Date(entry.timestamp).toLocaleString("es-CL")}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* Dialog de incidencia */}
      <Dialog open={incidentDialog} onOpenChange={setIncidentDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reportar incidencia — {trip.code}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tipo de incidencia</Label>
              <Select value={incidentType} onValueChange={setIncidentType}>
                <SelectTrigger><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
                <SelectContent>{INCIDENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Severidad</Label>
              <Select value={incidentSeverity} onValueChange={(v) => setIncidentSeverity(v as IncidentSeverity)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Descripción</Label>
              <textarea
                className="w-full min-h-[80px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 placeholder:text-muted-foreground resize-none"
                placeholder="Describe lo ocurrido…"
                value={incidentDesc}
                onChange={(e) => setIncidentDesc(e.target.value)}
              />
            </div>
            {(incidentSeverity === "alta" || incidentSeverity === "critica") && trip.status === "en_curso" && (
              <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/40 rounded-lg p-2">
                ⚠ Una incidencia {incidentSeverity} cambiará automáticamente el viaje a <strong>Retrasado</strong>.
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIncidentDialog(false)} disabled={reportIncident.isPending}>Cancelar</Button>
            <Button variant="destructive" onClick={handleReportIncident} disabled={!incidentType || !incidentDesc.trim() || reportIncident.isPending}>
              {reportIncident.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Reportar incidencia
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold mt-0.5">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function ResourceRow({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Link to={href} className="font-medium text-primary hover:underline">{value}</Link>
    </div>
  );
}
