import { useState } from "react";
import { Gavel, Plus, Loader2, Trophy, X, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useTenders, useCreateTender, useSimulateTender, useAwardTender, useCancelTender,
  useTrips, useCarriers,
} from "@/lib/api/hooks";
import type { Tender, TenderBid } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const clp = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

const STATUS_META: Record<string, { label: string; cls: string }> = {
  abierta:     { label: "Abierta",     cls: "bg-blue-100 text-blue-700" },
  adjudicada:  { label: "Adjudicada",  cls: "bg-green-100 text-green-700" },
  desierta:    { label: "Desierta",    cls: "bg-amber-100 text-amber-700" },
  cancelada:   { label: "Cancelada",   cls: "bg-muted text-muted-foreground" },
};

const BID_META: Record<string, { label: string; cls: string }> = {
  invitado:  { label: "Invitado",  cls: "text-muted-foreground" },
  ofertado:  { label: "Ofertó",    cls: "text-blue-600" },
  rechazado: { label: "Rechazó",   cls: "text-red-600" },
  ganador:   { label: "Ganador",   cls: "text-green-600 font-bold" },
  perdedor:  { label: "Perdió",    cls: "text-muted-foreground line-through" },
};

export function TenderingPage() {
  const { data: tenders = [], isLoading } = useTenders();
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Tender | null>(null);

  // mantener el detalle sincronizado con la data fresca
  const detailLive = detail ? tenders.find((t) => t.id === detail.id) ?? detail : null;

  return (
    <div>
      <PageHeader
        title="Licitaciones"
        subtitle="Carrier tendering — cotización y adjudicación a transportistas"
        action={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-1" />Nueva licitación</Button>}
      />

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              {["Código", "Viaje", "Estado", "Invitados", "Mejor oferta", "Objetivo", "Cierre"].map((h) => (
                <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Cargando…</td></tr>}
            {!isLoading && tenders.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-muted-foreground text-xs">Sin licitaciones</td></tr>}
            {tenders.map((t) => {
              const offers = t.bids.filter((b) => b.status === "ofertado" || b.status === "ganador");
              const best = offers.length ? Math.min(...offers.map((b) => b.amount ?? Infinity)) : null;
              const sm = STATUS_META[t.status];
              return (
                <tr key={t.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => setDetail(t)}>
                  <td className="px-4 py-3 font-medium">{t.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.tripId}</td>
                  <td className="px-4 py-3"><span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", sm.cls)}>{sm.label}</span></td>
                  <td className="px-4 py-3">{t.bids.length}</td>
                  <td className="px-4 py-3 tabular-nums">{t.status === "adjudicada" ? clp(t.awardedAmount) : clp(best)}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{clp(t.targetAmount)}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{t.deadline ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {createOpen && <CreateTenderDialog onClose={() => setCreateOpen(false)} />}
      {detailLive && <TenderDetailDialog tender={detailLive} onClose={() => setDetail(null)} />}
    </div>
  );
}

function CreateTenderDialog({ onClose }: { onClose: () => void }) {
  const { data: trips = [] } = useTrips();
  const { data: carriers = [] } = useCarriers();
  const create = useCreateTender();
  const [tripId, setTripId] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Transportistas subcontratados (no la flota propia car1)
  const subcontracted = carriers.filter((c) => c.id !== "car1");
  // Viajes programados (candidatos a subcontratar)
  const candidateTrips = trips.filter((t) => t.status === "programado");

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const submit = async () => {
    if (!tripId || selected.size === 0 || !target) { toast.error("Completa viaje, transportistas y monto objetivo"); return; }
    try {
      await create.mutateAsync({ tripId, carrierIds: [...selected], targetAmount: Number(target), deadline: deadline || undefined });
      toast.success("Licitación abierta");
      onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Error al crear"); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Nueva licitación</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Viaje a licitar</Label>
            <Select value={tripId} onValueChange={setTripId}>
              <SelectTrigger><SelectValue placeholder="Selecciona un viaje programado" /></SelectTrigger>
              <SelectContent>
                {candidateTrips.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">No hay viajes programados</div>}
                {candidateTrips.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.code} · {t.originCity} → {t.destinationCity} ({t.distanceKm} km)</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Monto objetivo (CLP)</Label>
              <Input type="number" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="500000" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Fecha de cierre</Label>
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Transportistas invitados</Label>
            <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
              {subcontracted.map((c) => (
                <button key={c.id} type="button" onClick={() => toggle(c.id)}
                  className={cn("flex items-center justify-between px-3 py-2 rounded-md border text-sm text-left",
                    selected.has(c.id) ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50")}>
                  <span>{c.name}</span>
                  <span className="text-xs text-muted-foreground">OTIF {c.otif}% · ★{c.rating}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={submit} disabled={create.isPending}>
              {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : `Abrir licitación (${selected.size})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TenderDetailDialog({ tender, onClose }: { tender: Tender; onClose: () => void }) {
  const simulate = useSimulateTender();
  const award = useAwardTender();
  const cancel = useCancelTender();
  const open = tender.status === "abierta";

  const doAward = async (b: TenderBid) => {
    try { await award.mutateAsync({ id: tender.id, carrierId: b.carrierId }); toast.success(`Adjudicada a ${b.carrierName}`); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Error"); }
  };

  const busy = simulate.isPending || award.isPending || cancel.isPending;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Gavel className="h-4 w-4" />{tender.code}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Viaje {tender.tripId} · objetivo <strong>{clp(tender.targetAmount)}</strong></span>
            <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", STATUS_META[tender.status].cls)}>{STATUS_META[tender.status].label}</span>
          </div>

          <div className="space-y-2">
            {tender.bids.map((b) => {
              const bm = BID_META[b.status];
              const canAward = open && b.status === "ofertado";
              const overTarget = b.amount != null && b.amount > tender.targetAmount;
              return (
                <div key={b.carrierId} className="flex items-center justify-between border rounded-md px-3 py-2">
                  <div>
                    <p className="text-sm font-medium flex items-center gap-1.5">
                      {b.status === "ganador" && <Trophy className="h-3.5 w-3.5 text-green-600" />}
                      {b.carrierName}
                    </p>
                    <p className={cn("text-xs", bm.cls)}>{bm.label}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={cn("text-sm tabular-nums", overTarget && "text-amber-600")}>{clp(b.amount)}</span>
                    {canAward && (
                      <Button size="sm" onClick={() => doAward(b)} disabled={busy}>
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Adjudicar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {tender.status === "adjudicada" && (
            <p className="text-sm text-green-700 bg-green-50 rounded-md px-3 py-2">
              ✓ Adjudicada a <strong>{tender.awardedCarrierName}</strong> por {clp(tender.awardedAmount)}
            </p>
          )}

          {open && (
            <div className="flex justify-between gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => cancel.mutate(tender.id)} disabled={busy}>
                <X className="h-4 w-4 mr-1" />Cancelar licitación
              </Button>
              <Button variant="secondary" size="sm" onClick={() => simulate.mutate(tender.id)} disabled={busy}>
                {simulate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-1" />Simular ofertas</>}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
