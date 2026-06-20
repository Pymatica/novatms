import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, CheckCircle2, XCircle, Clock, Search,
  X, Plus, ChevronRight, Truck, User, MapPin, ArrowRight,
  ShieldAlert, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useIncidents, useResolveIncident, useReportTripIncident, useTrips } from "@/lib/api/hooks";
import { INCIDENT_TYPES } from "@/mocks/incidents";
import type { Incident, IncidentSeverity } from "@/mocks/types";
import { cn } from "@/lib/utils";

type SeverityFilter = IncidentSeverity | "all";
type StateFilter = "all" | "abierta" | "resuelta";

const SEV_META: Record<IncidentSeverity, { label: string; color: string; bg: string }> = {
  baja:    { label: "Baja",    color: "text-slate-600",  bg: "bg-slate-100 dark:bg-slate-800" },
  media:   { label: "Media",   color: "text-amber-600",  bg: "bg-amber-100 dark:bg-amber-950/60" },
  alta:    { label: "Alta",    color: "text-orange-600", bg: "bg-orange-100 dark:bg-orange-950/60" },
  critica: { label: "Crítica", color: "text-red-600",    bg: "bg-red-100 dark:bg-red-950/50" },
};

const SEV_BAR: Record<IncidentSeverity, string> = {
  critica: "#ef4444", alta: "#f97316", media: "#f59e0b", baja: "#94a3b8",
};

function SevBadge({ severity }: { severity: IncidentSeverity }) {
  const m = SEV_META[severity];
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold shrink-0", m.color, m.bg)}>
      <AlertTriangle className="h-3 w-3" /> {m.label}
    </span>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h}h`;
  return `hace ${Math.floor(h / 24)}d`;
}

export function IncidentsPage() {
  const { data: incidents = [], isLoading } = useIncidents();
  const { data: trips = [] } = useTrips();
  const resolveIncident = useResolveIncident();
  const reportIncident = useReportTripIncident();

  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [state, setState] = useState<StateFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolveDialogId, setResolveDialogId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newTripId, setNewTripId] = useState("");
  const [newType, setNewType] = useState("");
  const [newSev, setNewSev] = useState<IncidentSeverity>("media");
  const [newDesc, setNewDesc] = useState("");

  const selected = incidents.find((i) => i.id === selectedId) ?? null;
  const resolveTarget = incidents.find((i) => i.id === resolveDialogId) ?? null;

  const filtered = useMemo(() => incidents.filter((i) => {
    if (severity !== "all" && i.severity !== severity) return false;
    if (state === "abierta" && i.resolved) return false;
    if (state === "resuelta" && !i.resolved) return false;
    const q = search.toLowerCase();
    if (q && !i.type.toLowerCase().includes(q) && !i.vehiclePlate.toLowerCase().includes(q) &&
        !i.driverName.toLowerCase().includes(q) && !i.description.toLowerCase().includes(q)) return false;
    return true;
  }), [incidents, severity, state, search]);

  const stats = useMemo(() => {
    const abiertas = incidents.filter((i) => !i.resolved);
    return {
      total: incidents.length,
      abiertas: abiertas.length,
      criticas: abiertas.filter((i) => i.severity === "critica").length,
      altas: abiertas.filter((i) => i.severity === "alta").length,
      resueltas: incidents.filter((i) => i.resolved).length,
    };
  }, [incidents]);

  const sevDist = useMemo(() => {
    const counts: Record<IncidentSeverity, number> = { baja: 0, media: 0, alta: 0, critica: 0 };
    incidents.forEach((i) => counts[i.severity]++);
    const max = Math.max(...Object.values(counts), 1);
    return (["critica", "alta", "media", "baja"] as IncidentSeverity[]).map((k) => ({
      sev: k, count: counts[k], pct: (counts[k] / max) * 100,
    }));
  }, [incidents]);

  const openTrips = trips.filter((t) => t.status === "en_curso" || t.status === "programado");

  async function handleResolve() {
    if (!resolveDialogId || !resolveNote.trim()) return;
    try {
      await resolveIncident.mutateAsync({ id: resolveDialogId, note: resolveNote });
      toast.success("Incidencia resuelta");
      setResolveDialogId(null);
      setResolveNote("");
      if (selectedId === resolveDialogId) setSelectedId(null);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al resolver");
    }
  }

  async function handleCreate() {
    if (!newTripId || !newType || !newDesc.trim()) return;
    try {
      await reportIncident.mutateAsync({ id: newTripId, type: newType, severity: newSev, description: newDesc });
      toast.success("Incidencia registrada");
      setCreateOpen(false);
      setNewTripId(""); setNewType(""); setNewDesc(""); setNewSev("media");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al crear");
    }
  }

  return (
    <div>
      <PageHeader
        title="Incidencias"
        subtitle="Gestión y resolución de incidencias operativas"
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Nueva incidencia
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
        <KpiCard label="Total" value={stats.total} />
        <KpiCard label="Abiertas" value={stats.abiertas} color="amber" icon={<Clock className="h-4 w-4 text-amber-500" />} />
        <KpiCard label="Críticas" value={stats.criticas} color="red" icon={<ShieldAlert className="h-4 w-4 text-red-500" />} />
        <KpiCard label="Altas" value={stats.altas} color="orange" icon={<AlertTriangle className="h-4 w-4 text-orange-500" />} />
        <KpiCard label="Resueltas" value={stats.resueltas} color="green" icon={<ShieldCheck className="h-4 w-4 text-green-500" />} />
      </div>

      <Card className="p-4 mb-4">
        <h3 className="text-sm font-semibold mb-3">Distribución por severidad</h3>
        <div className="space-y-2.5">
          {sevDist.map(({ sev, count, pct }) => (
            <div key={sev} className="flex items-center gap-3 text-xs">
              <span className="w-20 shrink-0"><SevBadge severity={sev} /></span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: SEV_BAR[sev] }} />
              </div>
              <span className="w-4 text-right font-medium text-muted-foreground">{count}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className={cn("grid gap-4", selected ? "lg:grid-cols-3" : "grid-cols-1")}>
        <div className={selected ? "lg:col-span-2" : ""}>
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-44">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input className="pl-8 h-8 text-xs" placeholder="Buscar tipo, patente, conductor…"
                value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <button onClick={() => setSearch("")} className="absolute right-2.5 top-2.5"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
            </div>
            <Select value={severity} onValueChange={(v) => setSeverity(v as SeverityFilter)}>
              <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Severidad" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {(["baja","media","alta","critica"] as IncidentSeverity[]).map((s) => (
                  <SelectItem key={s} value={s}>{SEV_META[s].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex rounded-md border overflow-hidden h-8">
              {(["all","abierta","resuelta"] as StateFilter[]).map((s) => (
                <button key={s} onClick={() => setState(s)}
                  className={cn("px-3 text-xs font-medium transition-colors",
                    state === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/60")}>
                  {s === "all" ? "Todos" : s === "abierta" ? "Abiertas" : "Resueltas"}
                </button>
              ))}
            </div>
          </div>

          <Card className="overflow-hidden">
            {isLoading ? (
              <p className="p-8 text-center text-sm text-muted-foreground">Cargando…</p>
            ) : filtered.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">Sin incidencias</p>
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((inc) => (
                  <IncidentRow key={inc.id} incident={inc} selected={inc.id === selectedId}
                    onSelect={() => setSelectedId(inc.id === selectedId ? null : inc.id)}
                    onResolve={() => { setResolveDialogId(inc.id); setResolveNote(""); }} />
                ))}
              </div>
            )}
          </Card>
          <p className="text-xs text-muted-foreground mt-2">{filtered.length} de {incidents.length} incidencias</p>
        </div>

        {selected && (
          <IncidentDetail incident={selected} onClose={() => setSelectedId(null)}
            onResolve={() => { setResolveDialogId(selected.id); setResolveNote(""); }} />
        )}
      </div>

      {/* Resolve dialog */}
      <Dialog open={!!resolveDialogId} onOpenChange={(o) => { if (!o) setResolveDialogId(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" /> Resolver incidencia
            </DialogTitle>
          </DialogHeader>
          {resolveTarget && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 mb-0.5">
                  <SevBadge severity={resolveTarget.severity} />
                  <span className="font-medium">{resolveTarget.type}</span>
                </div>
                <p className="text-muted-foreground text-xs mt-1">
                  {resolveTarget.vehiclePlate} · {resolveTarget.driverName} · {resolveTarget.routeName}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Nota de resolución <span className="text-red-500">*</span></label>
                <Textarea placeholder="Describe cómo se resolvió la situación…"
                  value={resolveNote} onChange={(e) => setResolveNote(e.target.value)} rows={3} className="text-sm" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setResolveDialogId(null)}>Cancelar</Button>
            <Button size="sm" disabled={!resolveNote.trim() || resolveIncident.isPending}
              onClick={handleResolve} className="bg-green-600 hover:bg-green-700 text-white">
              {resolveIncident.isPending ? "Resolviendo…" : "Marcar resuelta"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Nueva incidencia
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium mb-1.5 block">Viaje afectado <span className="text-red-500">*</span></label>
              <Select value={newTripId} onValueChange={setNewTripId}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Selecciona un viaje…" /></SelectTrigger>
                <SelectContent>
                  {openTrips.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.code} — {t.vehiclePlate} / {t.driverName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Tipo de incidencia <span className="text-red-500">*</span></label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Selecciona un tipo…" /></SelectTrigger>
                <SelectContent>
                  {INCIDENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium mb-2 block">Severidad <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-4 gap-2">
                {(["baja","media","alta","critica"] as IncidentSeverity[]).map((s) => (
                  <button key={s} onClick={() => setNewSev(s)}
                    className={cn("p-2 rounded-lg border-2 text-xs font-semibold transition-all flex justify-center",
                      newSev === s ? "border-primary shadow-sm" : "border-border hover:border-primary/40")}>
                    <SevBadge severity={s} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block">Descripción <span className="text-red-500">*</span></label>
              <Textarea placeholder="Describe la incidencia con detalle…"
                value={newDesc} onChange={(e) => setNewDesc(e.target.value)} rows={3} className="text-sm" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancelar</Button>
            <Button size="sm" disabled={!newTripId || !newType || !newDesc.trim() || reportIncident.isPending} onClick={handleCreate}>
              {reportIncident.isPending ? "Registrando…" : "Registrar incidencia"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KpiCard({ label, value, color, icon }: {
  label: string; value: number; color?: "amber"|"red"|"orange"|"green"; icon?: React.ReactNode;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className={cn("text-2xl font-bold",
        color === "amber" && "text-amber-500",
        color === "red" && "text-red-500",
        color === "orange" && "text-orange-500",
        color === "green" && "text-green-600",
      )}>{value}</p>
    </Card>
  );
}

function IncidentRow({ incident: i, selected, onSelect, onResolve }: {
  incident: Incident; selected: boolean; onSelect: () => void; onResolve: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors",
        selected ? "bg-primary/5" : "hover:bg-muted/50",
        !i.resolved && i.severity === "critica" && "border-l-4 border-l-red-500",
        !i.resolved && i.severity === "alta" && "border-l-4 border-l-orange-500",
      )}
      onClick={onSelect}
    >
      <div className="shrink-0">
        {i.resolved
          ? <CheckCircle2 className="h-4 w-4 text-green-500" />
          : <XCircle className="h-4 w-4 text-destructive" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <span className="font-medium text-sm">{i.type}</span>
          <SevBadge severity={i.severity} />
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1"><Truck className="h-3 w-3" />{i.vehiclePlate}</span>
          <span className="flex items-center gap-1"><User className="h-3 w-3" />{i.driverName}</span>
          <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{i.routeName}</span>
          <span><Clock className="h-3 w-3 inline mr-0.5" />{timeAgo(i.createdAt)}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {!i.resolved && (
          <Button size="sm" variant="outline"
            className="h-7 px-2 text-xs text-green-600 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-950/30"
            onClick={(e) => { e.stopPropagation(); onResolve(); }}>
            Resolver
          </Button>
        )}
        <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", selected && "rotate-90")} />
      </div>
    </div>
  );
}

function IncidentDetail({ incident: i, onClose, onResolve }: {
  incident: Incident; onClose: () => void; onResolve: () => void;
}) {
  return (
    <Card className="p-4 space-y-4 self-start sticky top-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-sm">{i.type}</h3>
          <p className="text-xs text-muted-foreground">{i.id.toUpperCase()}</p>
        </div>
        <div className="flex items-center gap-2">
          <SevBadge severity={i.severity} />
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
      </div>
      <Separator />
      <div className="flex items-center gap-2">
        {i.resolved
          ? <><CheckCircle2 className="h-4 w-4 text-green-500" /><span className="text-sm font-medium text-green-600">Resuelta</span></>
          : <><XCircle className="h-4 w-4 text-red-500" /><span className="text-sm font-medium text-red-600">Abierta</span></>}
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">Descripción</p>
        <p className="text-sm leading-relaxed">{i.description}</p>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Contexto operacional</p>
        <div className="space-y-1.5 text-xs">
          <DetailRow icon={<Truck className="h-3 w-3 text-primary" />} label="Vehículo" value={i.vehiclePlate} />
          <DetailRow icon={<User className="h-3 w-3 text-primary" />} label="Conductor" value={i.driverName} />
          <DetailRow icon={<MapPin className="h-3 w-3 text-primary" />} label="Ruta" value={i.routeName} />
          <DetailRow icon={<Clock className="h-3 w-3 text-primary" />} label="Reportada"
            value={`${timeAgo(i.createdAt)} · ${new Date(i.createdAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`} />
          <DetailRow icon={<User className="h-3 w-3 text-muted-foreground" />} label="Reportó" value={i.reportedBy} />
        </div>
      </div>
      {i.resolved && (
        <>
          <Separator />
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-green-500" /> Resolución
            </p>
            <div className="space-y-1.5 text-xs">
              <DetailRow icon={<User className="h-3 w-3 text-green-500" />} label="Resolvió" value={i.resolvedBy ?? "—"} />
              <DetailRow icon={<Clock className="h-3 w-3 text-green-500" />} label="A las"
                value={i.resolvedAt ? new Date(i.resolvedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" }) : "—"} />
            </div>
            {i.resolutionNote && (
              <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-2.5 text-xs text-green-800 dark:text-green-300 leading-relaxed">
                {i.resolutionNote}
              </div>
            )}
          </div>
        </>
      )}
      <Separator />
      <div className="space-y-2">
        <Link to={`/trips/${i.tripId}`}>
          <Button variant="outline" size="sm" className="w-full justify-between text-xs">
            Ver viaje <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
        {!i.resolved && (
          <Button size="sm" className="w-full bg-green-600 hover:bg-green-700 text-white text-xs" onClick={onResolve}>
            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Resolver incidencia
          </Button>
        )}
      </div>
    </Card>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium truncate">{value}</span>
    </div>
  );
}
