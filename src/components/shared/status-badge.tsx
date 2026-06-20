import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MAP: Record<string, { label: string; cls: string }> = {
  borrador: { label: "Borrador",  cls: "bg-muted text-muted-foreground" },
  pendiente: { label: "Pendiente", cls: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  asignada:  { label: "Asignada",  cls: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
  entregada: { label: "Entregada", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  cancelada: { label: "Cancelada", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  emitida:   { label: "Emitida",   cls: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  enviada:   { label: "Enviada",   cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  anulada:   { label: "Anulada",   cls: "bg-muted text-muted-foreground" },
  programado: { label: "Programado", cls: "bg-muted text-muted-foreground" },
  en_curso: { label: "En curso", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  retrasado: { label: "Retrasado", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  completado: { label: "Completado", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  disponible: { label: "Disponible", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  en_ruta: { label: "En ruta", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  mantenimiento: { label: "Mantenimiento", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  descanso: { label: "Descanso", cls: "bg-muted text-muted-foreground" },
  baja: { label: "Baja", cls: "bg-muted text-muted-foreground" },
  media: { label: "Media", cls: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  alta: { label: "Alta", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  critica: { label: "Crítica", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  en_proceso: { label: "En proceso", cls: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  ok: { label: "OK", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  desgaste: { label: "Desgaste", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  cambiar: { label: "Cambiar", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  abierta: { label: "Abierta", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  resuelta: { label: "Resuelta", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  vigente: { label: "Vigente", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  por_vencer: { label: "Por vencer", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  vencido: { label: "Vencido", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  activa: { label: "Activa", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  inactiva: { label: "Inactiva", cls: "bg-muted text-muted-foreground" },
  pagada: { label: "Pagada", cls: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  pendiente: { label: "Pendiente", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  vencida: { label: "Vencida", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = MAP[status];
  return <Badge variant="secondary" className={cn("font-medium", cfg?.cls)}>{cfg?.label ?? status}</Badge>;
}
