import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Play, CheckCircle, AlertTriangle, RotateCcw, Loader2,
  MessageSquare, TriangleAlert, ClipboardCheck, MapPin, History, Banknote,
  Plus, Trash2, Download,
} from "lucide-react";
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
  useAddTripNote, useReportTripIncident, usePod, useSubmitPod,
  useLiquidationByTrip, useCreateLiquidation, useUpdateLiquidationStatus,
  useFreightUnitsByTrip,
} from "@/lib/api/hooks";
import { tripRoute, positionAt } from "@/mocks/routes-geo";
import type { TripStatus, IncidentSeverity, PodStatus, ExpenseCategory } from "@/mocks/types";
import { podCompleteness, unitFillRate, STATUS_META as POD_STATUS_META, fmtDateTime } from "./pod-metrics";
import {
  expenseSummary, varianceLevel,
  LIQUIDATION_STATUS_META, VARIANCE_META, EXPENSE_CATEGORY_META,
  fmtClpFull, fmtPct,
} from "@/features/liquidations/liquidation-metrics";
import { podPdf, liquidationPdf } from "@/lib/pdf";
import { cn } from "@/lib/utils";

const INCIDENT_TYPES = ["Retraso en ruta", "Falla mecánica", "Documento faltante", "Desvío de ruta", "Carga dañada", "Accidente de tránsito", "Problema climático", "Otro"];
const SEVERITIES: { value: IncidentSeverity; label: string }[] = [
  { value: "baja", label: "Baja" }, { value: "media", label: "Media" },
  { value: "alta", label: "Alta" }, { value: "critica", label: "Crítica" },
];
const POD_STATUSES: { value: PodStatus; label: string }[] = [
  { value: "conforme",  label: "Conforme — entrega aceptada" },
  { value: "parcial",   label: "Parcial — entrega con observaciones" },
  { value: "rechazada", label: "Rechazada — cliente no acepta" },
];

type Tab = "operacion" | "pod" | "liquidacion" | "historial";

export function TripDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id);
  const { data: pod } = usePod(id);
  const { data: liquidation } = useLiquidationByTrip(id);
  const { data: freightUnits = [] } = useFreightUnitsByTrip(id);
  const fuTotalKg = freightUnits.reduce((s, f) => s + (f.weightKg ?? 0), 0);
  const createLiquidation = useCreateLiquidation();
  const updateLiqStatus = useUpdateLiquidationStatus();
  const updateStatus = useUpdateTripStatus();
  const updateProgress = useUpdateTripProgress();
  const addNote = useAddTripNote();
  const reportIncident = useReportTripIncident();
  const submitPod = useSubmitPod();

  const [tab, setTab] = useState<Tab>("operacion");
  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [incidentDialog, setIncidentDialog] = useState(false);
  const [incidentType, setIncidentType] = useState("");
  const [incidentSeverity, setIncidentSeverity] = useState<IncidentSeverity>("media");
  const [incidentDesc, setIncidentDesc] = useState("");

  // Liquidation form state
  const [liqExpenses, setLiqExpenses] = useState<{ category: ExpenseCategory; description: string; amount: string; date: string; receipt: string }[]>([
    { category: "combustible", description: "Combustible ruta", amount: "", date: "", receipt: "" },
  ]);
  const [liqNotes, setLiqNotes] = useState("");
  const [liqSubmitting, setLiqSubmitting] = useState(false);

  // POD form state
  const [podStatus, setPodStatus] = useState<PodStatus>("conforme");
  const [podReceiver, setPodReceiver] = useState("");
  const [podRut, setPodRut] = useState("");
  const [podObs, setPodObs] = useState("");
  const [podRejection, setPodRejection] = useState("");
  const [podUnits, setPodUnits] = useState<string>("");
  const [podSubmitting, setPodSubmitting] = useState(false);

  if (isLoading) return <p className="text-muted-foreground p-4">Cargando…</p>;
  if (!trip) return <p className="text-muted-foreground p-4">Viaje no encontrado.</p>;

  const displayProgress = localProgress ?? trip.progress;
  const route = tripRoute(trip);
  const [vLat, vLng] = positionAt(route, displayProgress / 100);
  const mapCenter: [number, number] = route.path[Math.floor(route.path.length / 2)];

  // Plain computation (no useMemo): keeping it a hook here caused a Rules-of-Hooks
  // violation because it sits after the isLoading/!trip early returns — on a hard
  // page load the loading render called fewer hooks than the loaded one, blanking the page.
  const markers: MapMarker[] = [
    { id: "origin", lat: route.path[0][0], lng: route.path[0][1], label: "Origen", sublabel: trip.stops[0]?.city, type: "origin" },
    { id: "dest", lat: route.path[route.path.length - 1][0], lng: route.path[route.path.length - 1][1], label: "Destino", sublabel: trip.stops[trip.stops.length - 1]?.city, type: "destination" },
  ];
  if (trip.status === "en_curso" || trip.status === "retrasado") {
    markers.push({ id: "vehicle", lat: vLat, lng: vLng, label: trip.vehiclePlate, sublabel: trip.driverName, type: "vehicle" });
  }

  const polylines: MapPolyline[] = [
    { id: "done", path: route.path.slice(0, Math.ceil(route.path.length * displayProgress / 100) + 1), color: "#3b82f6", weight: 4 },
    { id: "remaining", path: route.path.slice(Math.ceil(route.path.length * displayProgress / 100)), color: "#cbd5e1", weight: 3 },
  ];

  const isFinal = trip.status === "completado";
  const isBusy = updateStatus.isPending || addNote.isPending || reportIncident.isPending;
  const distanceDone = Math.round(trip.distanceKm * displayProgress / 100);
  const podMeta = pod ? POD_STATUS_META[pod.status] : null;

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

  const handleSubmitPod = async () => {
    if (!podReceiver.trim()) { toast.error("Ingresa el nombre del receptor"); return; }
    const units = parseInt(podUnits, 10);
    if (isNaN(units) || units < 0) { toast.error("Unidades entregadas inválidas"); return; }
    if (podStatus === "rechazada" && !podRejection.trim()) { toast.error("Indica la razón de rechazo"); return; }
    setPodSubmitting(true);
    try {
      await submitPod.mutateAsync({
        tripId: trip.id,
        orderId: trip.orderId,
        status: podStatus,
        receiverName: podReceiver.trim(),
        receiverRut: podRut.trim() || undefined,
        observations: podObs.trim() || undefined,
        rejectionReason: podStatus === "rechazada" ? podRejection.trim() : undefined,
        unitsDelivered: units,
        unitsOrdered: trip.stops?.[trip.stops.length - 1] ? units : units,
        createdBy: "Operador",
      });
      toast.success("POD registrado correctamente");
    } catch { toast.error("Error al registrar POD"); }
    finally { setPodSubmitting(false); }
  };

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
            {pod && podMeta && (
              <span className={cn("text-xs px-2 py-0.5 rounded-full font-semibold", podMeta.color, podMeta.bg)}>
                POD {podMeta.label}
              </span>
            )}
            <StatusBadge status={trip.status} />
          </div>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatCard label="Progreso" value={`${displayProgress}%`} sub={`${distanceDone} / ${trip.distanceKm} km`} />
        <StatCard
          label="ETA"
          value={trip.status === "completado" ? "Completado" : trip.etaMinutes > 60 ? `${Math.round(trip.etaMinutes / 60)}h ${trip.etaMinutes % 60}m` : `${trip.etaMinutes} min`}
          sub="tiempo estimado"
        />
        <StatCard label="Distancia total" value={`${trip.distanceKm} km`} sub={route.name} />
        <StatCard
          label="Fecha planificada"
          value={new Date(trip.plannedAt).toLocaleDateString("es-CL")}
          sub={trip.startedAt ? `Inicio: ${new Date(trip.startedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : "Sin iniciar"}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-0 mb-4 border-b">
        {([
          { key: "operacion", label: "Operación", icon: <MapPin className="h-3.5 w-3.5" /> },
          { key: "pod",         label: pod ? `POD · ${POD_STATUS_META[pod.status].label}` : "POD / Entrega", icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
          { key: "liquidacion", label: liquidation ? `Liquidación · ${LIQUIDATION_STATUS_META[liquidation.status].label}` : "Liquidación", icon: <Banknote className="h-3.5 w-3.5" /> },
          { key: "historial",   label: "Historial", icon: <History className="h-3.5 w-3.5" /> },
        ] as { key: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ── TAB OPERACIÓN ─────────────────────────────────────────────────────── */}
      {tab === "operacion" && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <Card className="overflow-hidden h-[22rem]">
              <MapView markers={markers} polylines={polylines} center={mapCenter} zoom={7} />
            </Card>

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

            {freightUnits.length > 0 && (
              <Card className="p-4">
                <h3 className="font-semibold text-sm mb-3 flex items-center justify-between">
                  <span>Unidades de carga{freightUnits.length > 1 ? " (consolidado)" : ""}</span>
                  <span className="text-xs text-muted-foreground">{freightUnits.length} FU · {fuTotalKg.toLocaleString("es-CL")} kg</span>
                </h3>
                <div className="space-y-2">
                  {freightUnits.map((fu) => (
                    <div key={fu.id} className="flex items-center justify-between text-sm border rounded-md px-3 py-2">
                      <div>
                        <span className="font-medium">{fu.code}</span>
                        <span className="text-muted-foreground text-xs ml-2">{fu.customerName}</span>
                        <p className="text-xs text-muted-foreground">{fu.originCity} → {fu.destinationCity}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{fu.weightKg.toLocaleString("es-CL")} kg</p>
                        <p className="text-xs text-muted-foreground">{fu.units} bultos · {fu.volumeM3} m³</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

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

          <div className="space-y-4">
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
                      <Button className="w-full justify-start" onClick={() => { transition("completado", "¡Viaje completado!"); setTab("pod"); }} disabled={isBusy}>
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
                      <Button className="w-full justify-start" variant="outline" onClick={() => { transition("completado", "Viaje completado"); setTab("pod"); }} disabled={isBusy}>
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

            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm">Recursos asignados</h3>
              <ResourceRow label="Vehículo" value={trip.vehiclePlate} href={`/vehicles/${trip.vehicleId}`} />
              <ResourceRow label="Conductor" value={trip.driverName} href={`/drivers/${trip.driverId}`} />
              <Separator />
              <ResourceRow label="Orden" value={trip.orderId} href={`/orders/${trip.orderId}`} />
            </Card>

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
          </div>
        </div>
      )}

      {/* ── TAB POD / ENTREGA ─────────────────────────────────────────────────── */}
      {tab === "pod" && (
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Panel izquierdo: POD existente o formulario */}
          {pod ? (
            <div className="space-y-4">
              {/* Resumen del POD */}
              <Card className={cn("p-4 border-2", podMeta?.border)}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4" />
                    Prueba de Entrega
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => podPdf(pod, trip)}>
                      <Download className="h-3.5 w-3.5 mr-1" />PDF
                    </Button>
                    <span className={cn("text-xs px-2.5 py-1 rounded-full font-bold", podMeta?.color, podMeta?.bg)}>
                      {podMeta?.label}
                    </span>
                  </div>
                </div>

                {/* Completitud */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Completitud del POD</span>
                    <span className="font-medium">{podCompleteness(pod)}%</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full", podCompleteness(pod) >= 80 ? "bg-green-500" : "bg-amber-500")}
                      style={{ width: `${podCompleteness(pod)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <PodField label="Receptor" value={pod.receiverName} />
                  {pod.receiverRut && <PodField label="RUT" value={pod.receiverRut} />}
                  <PodField label="Entregado" value={fmtDateTime(pod.deliveredAt)} />
                  <PodField
                    label="Unidades"
                    value={`${pod.unitsDelivered} / ${pod.unitsOrdered} (${unitFillRate(pod)}%)`}
                    highlight={unitFillRate(pod) < 100}
                  />
                  <PodField label="Registrado por" value={pod.createdBy} />
                  <PodField label="Firma" value={pod.signatureDataUrl ? "✓ Capturada" : "No disponible"} />
                </div>

                {pod.observations && (
                  <div className="mt-3 bg-muted/50 rounded-lg p-3 text-xs">
                    <p className="text-muted-foreground font-medium mb-1">Observaciones</p>
                    <p>{pod.observations}</p>
                  </div>
                )}

                {pod.rejectionReason && (
                  <div className="mt-3 bg-red-50 dark:bg-red-950/30 rounded-lg p-3 text-xs border border-red-200 dark:border-red-800">
                    <p className="text-red-700 dark:text-red-400 font-medium mb-1">Razón de rechazo</p>
                    <p className="text-red-600 dark:text-red-300">{pod.rejectionReason}</p>
                  </div>
                )}
              </Card>

              {/* Fotos */}
              {pod.photoUrls.length > 0 && (
                <Card className="p-4">
                  <h4 className="text-sm font-semibold mb-3">Evidencia fotográfica</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {pod.photoUrls.map((url, i) => (
                      <div key={i} className="aspect-square rounded-lg bg-muted flex items-center justify-center text-xs text-muted-foreground border">
                        📷 Foto {i + 1}
                        <span className="sr-only">{url}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Actualizar POD — disponible para rechazadas o parciales */}
              {(pod.status === "rechazada" || pod.status === "parcial") && (
                <Card className="p-4 border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-700 dark:text-amber-400 mb-3">
                    Este POD puede actualizarse con una nueva entrega.
                  </p>
                  <Button size="sm" variant="outline" onClick={() => {
                    setPodReceiver(pod.receiverName);
                    setPodRut(pod.receiverRut ?? "");
                    setPodUnits(String(pod.unitsOrdered));
                    // show form by clearing pod ref → achieved by showing form panel
                  }}>
                    Registrar nueva entrega
                  </Button>
                </Card>
              )}
            </div>
          ) : (
            /* Formulario de registro de POD */
            <Card className="p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                Registrar Prueba de Entrega
              </h3>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Estado de entrega *</Label>
                  <Select value={podStatus} onValueChange={(v) => setPodStatus(v as PodStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POD_STATUSES.map((s) => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nombre receptor *</Label>
                    <Input
                      placeholder="Nombre completo"
                      value={podReceiver}
                      onChange={(e) => setPodReceiver(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">RUT receptor</Label>
                    <Input
                      placeholder="12.345.678-9"
                      value={podRut}
                      onChange={(e) => setPodRut(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Unidades entregadas *</Label>
                  <Input
                    type="number" min={0} placeholder="0"
                    value={podUnits}
                    onChange={(e) => setPodUnits(e.target.value)}
                  />
                </div>

                {podStatus === "rechazada" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Razón de rechazo *</Label>
                    <textarea
                      className="w-full min-h-[72px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 placeholder:text-muted-foreground resize-none"
                      placeholder="Describe por qué el cliente rechaza la entrega…"
                      value={podRejection}
                      onChange={(e) => setPodRejection(e.target.value)}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Observaciones</Label>
                  <textarea
                    className="w-full min-h-[60px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 placeholder:text-muted-foreground resize-none"
                    placeholder="Condición de la carga, comentarios del receptor…"
                    value={podObs}
                    onChange={(e) => setPodObs(e.target.value)}
                  />
                </div>

                {podStatus !== "rechazada" && (
                  <div className="border border-dashed rounded-lg p-4 text-center text-xs text-muted-foreground">
                    <p className="mb-1">📷 Adjuntar fotos de evidencia</p>
                    <p className="text-[11px]">Funcionalidad disponible en app móvil</p>
                  </div>
                )}

                <Button
                  className="w-full"
                  onClick={handleSubmitPod}
                  disabled={podSubmitting || !podReceiver.trim() || podUnits === ""}
                >
                  {podSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ClipboardCheck className="h-4 w-4 mr-2" />}
                  Registrar entrega
                </Button>
              </div>
            </Card>
          )}

          {/* Panel derecho: instrucciones o estado */}
          <div className="space-y-4">
            <Card className="p-4">
              <h4 className="font-semibold text-sm mb-3">Información de la entrega</h4>
              <div className="space-y-3 text-sm">
                <ResourceRow label="Orden" value={trip.orderId} href={`/orders/${trip.orderId}`} />
                <ResourceRow label="Conductor" value={trip.driverName} href={`/drivers/${trip.driverId}`} />
                <ResourceRow label="Vehículo" value={trip.vehiclePlate} href={`/vehicles/${trip.vehicleId}`} />
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Destino</span>
                  <span className="font-medium">{trip.stops[trip.stops.length - 1]?.city ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dirección</span>
                  <span className="font-medium text-right text-xs">{trip.stops[trip.stops.length - 1]?.address ?? "—"}</span>
                </div>
              </div>
            </Card>

            <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
              <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">Protocolo de entrega</h4>
              <ol className="text-xs text-blue-700 dark:text-blue-400 space-y-1.5 list-decimal list-inside">
                <li>Verificar identidad del receptor con cédula o RUT</li>
                <li>Contar y revisar las unidades antes de la firma</li>
                <li>Fotografiar la carga al momento de la entrega</li>
                <li>Obtener firma del receptor en el dispositivo</li>
                <li>En caso de rechazo, documentar la razón y retornar carga</li>
              </ol>
            </Card>
          </div>
        </div>
      )}

      {/* ── TAB LIQUIDACIÓN ──────────────────────────────────────────────────── */}
      {tab === "liquidacion" && (() => {
        const liq = liquidation;
        if (liq) {
          const sm = LIQUIDATION_STATUS_META[liq.status];
          const vm = VARIANCE_META[varianceLevel(liq.variancePct)];
          const summary = expenseSummary(liq.expenses);
          const canApprove = liq.status === "enviada";
          const canSubmit  = liq.status === "borrador";
          return (
            <div className="grid lg:grid-cols-2 gap-4">
              {/* Panel izquierdo: resumen financiero */}
              <div className="space-y-4">
                <Card className={cn("p-4 border-2", sm.border)}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2"><Banknote className="h-4 w-4" />Liquidación</h3>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => liquidationPdf(liq, trip)}>
                        <Download className="h-3.5 w-3.5 mr-1" />PDF
                      </Button>
                      <span className={cn("text-xs px-2.5 py-1 rounded-full font-bold", sm.color, sm.bg)}>{sm.label}</span>
                    </div>
                  </div>

                  {/* Planned vs Real */}
                  <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Planificado</p>
                      <p className="text-lg font-bold">{fmtClpFull(liq.plannedCost)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Real</p>
                      <p className="text-lg font-bold">{fmtClpFull(liq.realCost)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Varianza</p>
                      <p className={cn("text-lg font-bold", vm.color)}>{fmtPct(liq.variancePct)}</p>
                    </div>
                  </div>

                  {/* Barra de varianza */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Costo real vs planificado</span>
                      <span className={cn("font-medium", vm.color)}>{vm.label}</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", liq.variancePct > 25 ? "bg-red-500" : liq.variancePct > 10 ? "bg-amber-500" : "bg-green-500")}
                        style={{ width: `${Math.min(Math.abs(liq.variancePct) * 2, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Margen */}
                  <div className="flex justify-between items-center p-3 bg-muted/40 rounded-lg">
                    <div>
                      <p className="text-xs text-muted-foreground">Ingresos</p>
                      <p className="font-semibold">{fmtClpFull(liq.revenue)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Margen neto</p>
                      <p className={cn("font-bold text-lg", liq.marginPct >= 8 ? "text-green-600" : liq.marginPct >= 0 ? "text-amber-600" : "text-red-600")}>
                        {liq.marginPct.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  {liq.rejectionNote && (
                    <div className="mt-3 bg-red-50 dark:bg-red-950/30 rounded-lg p-3 text-xs border border-red-200 dark:border-red-800">
                      <p className="text-red-700 dark:text-red-400 font-medium mb-1">Motivo de rechazo</p>
                      <p className="text-red-600 dark:text-red-300">{liq.rejectionNote}</p>
                    </div>
                  )}
                </Card>

                {/* Acciones de aprobación */}
                {(canApprove || canSubmit) && (
                  <Card className="p-4">
                    <h4 className="text-sm font-semibold mb-3">Acciones</h4>
                    <div className="space-y-2">
                      {canSubmit && (
                        <button
                          onClick={async () => { await updateLiqStatus.mutateAsync({ id: liq.id, status: "enviada" }); toast.success("Liquidación enviada para aprobación"); }}
                          disabled={updateLiqStatus.isPending}
                          className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                        >
                          {updateLiqStatus.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                          Enviar para aprobación
                        </button>
                      )}
                      {canApprove && (
                        <>
                          <button
                            onClick={async () => { await updateLiqStatus.mutateAsync({ id: liq.id, status: "aprobada" }); toast.success("Liquidación aprobada"); }}
                            disabled={updateLiqStatus.isPending}
                            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                          >
                            <CheckCircle className="h-4 w-4" />Aprobar liquidación
                          </button>
                          <button
                            onClick={async () => { await updateLiqStatus.mutateAsync({ id: liq.id, status: "rechazada", meta: { rejectionNote: "Revisar respaldos de gastos" } }); toast.error("Liquidación rechazada"); }}
                            disabled={updateLiqStatus.isPending}
                            className="w-full flex items-center justify-center gap-2 border border-red-300 text-red-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                          >
                            Rechazar
                          </button>
                        </>
                      )}
                    </div>
                  </Card>
                )}
              </div>

              {/* Panel derecho: desglose de gastos */}
              <div className="space-y-4">
                <Card className="p-4">
                  <h4 className="text-sm font-semibold mb-3">Gastos por categoría</h4>
                  <div className="space-y-2.5">
                    {summary.map((s) => {
                      const meta = EXPENSE_CATEGORY_META[s.category];
                      return (
                        <div key={s.category}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="flex items-center gap-1.5">
                              <span>{meta.icon}</span>
                              <span className={cn("font-medium", meta.color)}>{meta.label}</span>
                              <span className="text-muted-foreground">× {s.count}</span>
                            </span>
                            <span className="font-semibold">{fmtClpFull(s.total)}</span>
                          </div>
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary/60 rounded-full" style={{ width: `${s.pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-4">
                  <h4 className="text-sm font-semibold mb-3">Detalle de gastos</h4>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {liq.expenses.map((e) => {
                      const meta = EXPENSE_CATEGORY_META[e.category];
                      return (
                        <div key={e.id} className="flex items-center justify-between text-xs py-1.5 border-b last:border-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span>{meta.icon}</span>
                            <div className="min-w-0">
                              <p className="font-medium truncate">{e.description}</p>
                              <p className="text-muted-foreground">{e.date}{e.receipt ? ` · ${e.receipt}` : ""}</p>
                            </div>
                          </div>
                          <span className="font-semibold shrink-0 ml-2">{fmtClpFull(e.amount)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between font-semibold text-sm mt-3 pt-3 border-t">
                    <span>Total real</span>
                    <span>{fmtClpFull(liq.realCost)}</span>
                  </div>
                </Card>
              </div>
            </div>
          );
        }

        // Formulario de nueva liquidación (solo viajes completados)
        if (!isFinal) {
          return (
            <Card className="p-6 text-center text-muted-foreground">
              <Banknote className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">La liquidación se puede crear una vez que el viaje esté completado.</p>
            </Card>
          );
        }

        const addExpense = () => setLiqExpenses((prev) => [...prev, { category: "otro", description: "", amount: "", date: "", receipt: "" }]);
        const removeExpense = (i: number) => setLiqExpenses((prev) => prev.filter((_, j) => j !== i));

        const handleCreateLiq = async () => {
          const validExpenses = liqExpenses.filter((e) => e.description.trim() && parseFloat(e.amount) > 0);
          if (validExpenses.length === 0) { toast.error("Agrega al menos un gasto válido"); return; }
          setLiqSubmitting(true);
          try {
            await createLiquidation.mutateAsync({
              tripId: trip.id, orderId: trip.orderId,
              plannedCost: 500_000, // fallback; ideally from order
              revenue: 300_000,
              expenses: validExpenses.map((e) => ({
                category: e.category as ExpenseCategory,
                description: e.description.trim(),
                amount: Math.round(parseFloat(e.amount)),
                date: e.date || new Date().toISOString().slice(0, 10),
                receipt: e.receipt.trim() || undefined,
              })),
              notes: liqNotes.trim() || undefined,
              createdBy: "Operador",
            });
            toast.success("Liquidación creada");
          } catch { toast.error("Error al crear liquidación"); }
          finally { setLiqSubmitting(false); }
        };

        return (
          <div className="grid lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Banknote className="h-4 w-4" />Nueva Liquidación
              </h3>

              <div className="space-y-3 mb-4">
                {liqExpenses.map((exp, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-start text-xs">
                    <select
                      value={exp.category}
                      onChange={(e) => setLiqExpenses((prev) => prev.map((r, j) => j === i ? { ...r, category: e.target.value as ExpenseCategory } : r))}
                      className="col-span-3 h-8 rounded-lg border border-input bg-transparent px-2 text-xs"
                    >
                      {(["combustible", "peajes", "viáticos", "reparación", "otro"] as ExpenseCategory[]).map((c) => (
                        <option key={c} value={c}>{EXPENSE_CATEGORY_META[c].label}</option>
                      ))}
                    </select>
                    <input
                      placeholder="Descripción"
                      value={exp.description}
                      onChange={(e) => setLiqExpenses((prev) => prev.map((r, j) => j === i ? { ...r, description: e.target.value } : r))}
                      className="col-span-4 h-8 rounded-lg border border-input bg-transparent px-2 text-xs placeholder:text-muted-foreground"
                    />
                    <input
                      type="number" placeholder="Monto $"
                      value={exp.amount}
                      onChange={(e) => setLiqExpenses((prev) => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
                      className="col-span-3 h-8 rounded-lg border border-input bg-transparent px-2 text-xs placeholder:text-muted-foreground"
                    />
                    <button
                      onClick={() => removeExpense(i)}
                      disabled={liqExpenses.length === 1}
                      className="col-span-2 h-8 flex items-center justify-center text-red-500 hover:text-red-700 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button onClick={addExpense} className="flex items-center gap-1.5 text-xs text-primary hover:underline mb-4">
                <Plus className="h-3.5 w-3.5" />Agregar gasto
              </button>

              <textarea
                className="w-full min-h-[60px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground resize-none mb-4"
                placeholder="Observaciones…"
                value={liqNotes}
                onChange={(e) => setLiqNotes(e.target.value)}
              />

              <button
                onClick={handleCreateLiq}
                disabled={liqSubmitting}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
              >
                {liqSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
                Crear liquidación
              </button>
            </Card>

            <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 self-start">
              <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">Instrucciones</h4>
              <ul className="text-xs text-blue-700 dark:text-blue-400 space-y-1.5 list-disc list-inside">
                <li>Registra todos los gastos con respaldo (boleta o factura)</li>
                <li>Combustible: total de cargas del viaje</li>
                <li>Peajes: suma según comprobantes</li>
                <li>Viáticos: según política de la empresa</li>
                <li>Cualquier reparación debe incluir número de factura del taller</li>
              </ul>
            </Card>
          </div>
        );
      })()}

      {/* ── TAB HISTORIAL ─────────────────────────────────────────────────────── */}
      {tab === "historial" && (
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Eventos del viaje */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-4">Eventos del viaje</h3>
            {trip.events.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Sin eventos registrados</p>
            ) : (
              <ol className="relative pl-5 space-y-3">
                <div className="absolute left-2 top-0 bottom-0 w-px bg-border" />
                {[...trip.events].map((ev) => (
                  <li key={ev.id} className="relative text-xs">
                    <span className="absolute -left-[13px] top-1 h-2 w-2 rounded-full border-2 border-background bg-muted-foreground/60" />
                    <div className="flex items-start gap-2">
                      <span className="text-base leading-none mt-0.5">{
                        ({ salida_origen: "🚛", parada: "⏸", reanudacion: "▶", llegada_destino: "🏁", retraso_detectado: "⚠️", incidente: "🚨", nota_operador: "📝" } as Record<string, string>)[ev.type] ?? "•"
                      }</span>
                      <div>
                        <p className="font-medium">{{
                          salida_origen: "Salida desde origen", parada: "Parada",
                          reanudacion: "Reanudación", llegada_destino: "Llegada a destino",
                          retraso_detectado: "Retraso detectado", incidente: "Incidente reportado",
                          nota_operador: "Nota del operador",
                        }[ev.type] ?? ev.type}</p>
                        {ev.note && <p className="text-muted-foreground mt-0.5">{ev.note}</p>}
                        <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                          {new Date(ev.timestamp).toLocaleString("es-CL")}
                          {!ev.auto && " · operador"}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {/* Log de actividad */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-4">Log de actividad</h3>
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
      )}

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

function PodField({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("font-medium text-sm", highlight && "text-amber-600")}>{value}</p>
    </div>
  );
}
