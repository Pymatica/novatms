import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Zap, RotateCcw, ArrowRight, Fuel, Wind, Clock, TrendingDown } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MapView, type MapMarker, type MapPolyline } from "@/components/shared/map-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SCENARIOS, SCENARIO_IDS } from "@/mocks/delivery-scenario";
import { pathDistanceKm, nearestNeighborOrder, twoOptImprove, routeMetrics, type LatLng } from "@/lib/geo";
import { cn } from "@/lib/utils";

type Algorithm = "original" | "nn" | "nn2opt";

const ALGO_META: Record<Algorithm, { label: string; color: string; short: string }> = {
  original: { label: "Orden original", color: "#94a3b8", short: "Original" },
  nn:       { label: "Vecino más cercano", color: "#3b82f6", short: "NN" },
  nn2opt:   { label: "NN + 2-opt ★", color: "#22c55e", short: "2-opt" },
};

const fmt = (n: number) => `${n.toFixed(1)} km`;
const fmtMin = (m: number) => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
const fmtClp = (n: number) => `$${n.toLocaleString("es-CL")}`;
const pct = (from: number, to: number) => (((from - to) / from) * 100).toFixed(1);

export function OptimizationPage() {
  const [scenarioId, setScenarioId] = useState("metro-rm");
  const [algorithm, setAlgorithm] = useState<Algorithm>("nn2opt");

  const scenario = SCENARIOS[scenarioId];
  const { depot, stops } = scenario;
  const stopCoords: LatLng[] = stops.map((s) => s.coord);

  // Compute all three orderings once per scenario
  const nnOrder    = useMemo(() => nearestNeighborOrder(depot.coord, stopCoords), [depot, stopCoords]);
  const nn2optOrder = useMemo(() => twoOptImprove(depot.coord, stopCoords),       [depot, stopCoords]);

  const buildPath = (order: number[]) =>
    [depot.coord, ...order.map((i) => stopCoords[i]), depot.coord];

  const originalPath = [depot.coord, ...stopCoords, depot.coord];
  const nnPath       = buildPath(nnOrder);
  const nn2optPath   = buildPath(nn2optOrder);

  const originalKm  = useMemo(() => pathDistanceKm(originalPath), [originalPath]);
  const nnKm        = useMemo(() => pathDistanceKm(nnPath),       [nnPath]);
  const nn2optKm    = useMemo(() => pathDistanceKm(nn2optPath),   [nn2optPath]);

  const metricsOriginal = useMemo(() => routeMetrics(originalKm, stops.length), [originalKm, stops.length]);
  const metricsNN       = useMemo(() => routeMetrics(nnKm,       stops.length), [nnKm,       stops.length]);
  const metricsNN2opt   = useMemo(() => routeMetrics(nn2optKm,   stops.length), [nn2optKm,   stops.length]);

  // Active display
  const activeOrder = algorithm === "original" ? stops.map((_, i) => i) : algorithm === "nn" ? nnOrder : nn2optOrder;
  const activeKm    = algorithm === "original" ? originalKm : algorithm === "nn" ? nnKm : nn2optKm;
  const activeColor = ALGO_META[algorithm].color;
  const activeMetrics = algorithm === "original" ? metricsOriginal : algorithm === "nn" ? metricsNN : metricsNN2opt;

  const markers: MapMarker[] = useMemo(() => [
    { id: depot.id, lat: depot.coord[0], lng: depot.coord[1], label: "Depósito", sublabel: depot.name, type: "vehicle" },
    ...activeOrder.map((idx, seq) => ({
      id: stops[idx].id, lat: stops[idx].coord[0], lng: stops[idx].coord[1],
      label: `${seq + 1}. ${stops[idx].name}`, sublabel: "Entrega",
      type: (seq === 0 ? "origin" : seq === activeOrder.length - 1 ? "destination" : "default") as MapMarker["type"],
    })),
  ], [activeOrder, depot, stops]);

  const mapPath: LatLng[] = [depot.coord, ...activeOrder.map((i) => stopCoords[i]), depot.coord];
  const polylines: MapPolyline[] = [{ id: "route", path: mapPath, color: activeColor, weight: 4 }];

  const center: [number, number] = [
    (depot.coord[0] + stops.reduce((s, p) => s + p.coord[0], 0)) / (stops.length + 1),
    (depot.coord[1] + stops.reduce((s, p) => s + p.coord[1], 0)) / (stops.length + 1),
  ];

  return (
    <div>
      <PageHeader
        title="Optimización de Rutas"
        subtitle="Comparativa de algoritmos con métricas reales de operación"
        action={
          <Link to="/planning">
            <Button size="sm" variant="outline">Ir a Planificación <ArrowRight className="h-4 w-4 ml-1" /></Button>
          </Link>
        }
      />

      {/* Selector de escenario */}
      <div className="flex gap-1 mb-4 border-b">
        {SCENARIO_IDS.map((sid) => (
          <button
            key={sid}
            onClick={() => { setScenarioId(sid); setAlgorithm("nn2opt"); }}
            className={cn(
              "px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
              scenarioId === sid
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {SCENARIOS[sid].label}
            <span className="ml-1.5 text-xs opacity-60">({SCENARIOS[sid].stops.length} paradas)</span>
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground mb-4">{scenario.description}</p>

      {/* Tarjetas de comparativa — los 3 algoritmos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        {(["original", "nn", "nn2opt"] as Algorithm[]).map((algo) => {
          const km = algo === "original" ? originalKm : algo === "nn" ? nnKm : nn2optKm;
          const saving = algo === "original" ? null : pct(originalKm, km);
          const isActive = algorithm === algo;
          return (
            <button
              key={algo}
              onClick={() => setAlgorithm(algo)}
              className={cn(
                "text-left p-4 rounded-xl border-2 transition-all",
                isActive ? "border-primary shadow-md" : "border-border hover:border-primary/40",
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {ALGO_META[algo].short}
                </span>
                {saving && (
                  <span className="text-xs font-bold text-green-600 bg-green-100 dark:bg-green-950/60 px-1.5 rounded">
                    -{saving}%
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold" style={{ color: algo !== "original" ? ALGO_META[algo].color : undefined }}>
                {fmt(km)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{ALGO_META[algo].label}</p>
            </button>
          );
        })}
      </div>

      {/* Botones de algoritmo */}
      <div className="flex gap-2 mb-4">
        {(["original", "nn", "nn2opt"] as Algorithm[]).map((algo) => (
          <Button
            key={algo}
            size="sm"
            variant={algorithm === algo ? "default" : "outline"}
            onClick={() => setAlgorithm(algo)}
            className={cn(algorithm === algo && algo === "nn" && "bg-blue-600 hover:bg-blue-700",
                          algorithm === algo && algo === "nn2opt" && "bg-green-600 hover:bg-green-700")}
          >
            {algo === "nn2opt" && <Zap className="h-3.5 w-3.5 mr-1" />}
            {algo === "original" && <RotateCcw className="h-3.5 w-3.5 mr-1" />}
            {ALGO_META[algo].label}
          </Button>
        ))}
      </div>

      {/* Layout principal */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Mapa */}
        <Card className="lg:col-span-2 overflow-hidden h-[26rem]">
          <MapView markers={markers} polylines={polylines} center={center} zoom={11} />
        </Card>

        {/* Panel derecho */}
        <div className="space-y-3">
          {/* Métricas de la ruta activa */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
              <TrendingDown className="h-4 w-4" />
              Métricas — {ALGO_META[algorithm].short}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <MetricTile icon={<Fuel className="h-4 w-4 text-amber-500" />} label="Combustible" value={`${activeMetrics.fuelL} L`} sub={fmtClp(activeMetrics.fuelCost)} />
              <MetricTile icon={<Wind className="h-4 w-4 text-green-500" />} label="CO₂ emitido" value={`${activeMetrics.co2Kg} kg`} sub="carbono" />
              <MetricTile icon={<Clock className="h-4 w-4 text-blue-500" />} label="Tiempo total" value={fmtMin(activeMetrics.totalMinutes)} sub="conducción + paradas" />
              <MetricTile icon={<Zap className="h-4 w-4 text-primary" />} label="Distancia" value={fmt(activeKm)} sub={`${stops.length} entregas`} />
            </div>

            {algorithm !== "original" && (
              <>
                <Separator className="my-3" />
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Ahorro vs original</h4>
                <div className="space-y-1.5 text-xs">
                  <SavingRow label="Distancia" from={originalKm.toFixed(1)} to={activeKm.toFixed(1)} unit="km" pctVal={pct(originalKm, activeKm)} />
                  <SavingRow label="Combustible" from={String(metricsOriginal.fuelL)} to={String(activeMetrics.fuelL)} unit="L" pctVal={pct(metricsOriginal.fuelL, activeMetrics.fuelL)} />
                  <SavingRow label="Costo" from={fmtClp(metricsOriginal.fuelCost)} to={fmtClp(activeMetrics.fuelCost)} unit="" pctVal={pct(metricsOriginal.fuelCost, activeMetrics.fuelCost)} />
                  <SavingRow label="CO₂" from={String(metricsOriginal.co2Kg)} to={String(activeMetrics.co2Kg)} unit="kg" pctVal={pct(metricsOriginal.co2Kg, activeMetrics.co2Kg)} />
                  <SavingRow label="Tiempo" from={fmtMin(metricsOriginal.totalMinutes)} to={fmtMin(activeMetrics.totalMinutes)} unit="" pctVal={pct(metricsOriginal.totalMinutes, activeMetrics.totalMinutes)} />
                </div>
              </>
            )}
          </Card>

          {/* Secuencia de paradas */}
          <Card className="p-4 max-h-52 overflow-y-auto">
            <h3 className="font-semibold text-sm mb-3">
              Secuencia <span className="text-muted-foreground font-normal">({ALGO_META[algorithm].short})</span>
            </h3>
            <ol className="space-y-1.5">
              <li className="text-xs text-muted-foreground flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-muted grid place-items-center text-[10px]">D</span>
                {depot.name}
              </li>
              {activeOrder.map((idx, seq) => (
                <li key={stops[idx].id} className="text-xs flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full bg-primary text-primary-foreground grid place-items-center text-[10px] shrink-0">
                    {seq + 1}
                  </span>
                  <span className="font-medium">{stops[idx].name}</span>
                </li>
              ))}
              <li className="text-xs text-muted-foreground flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-muted grid place-items-center text-[10px]">D</span>
                {depot.name} (retorno)
              </li>
            </ol>
          </Card>

          {/* Comparativa de los 3 algoritmos */}
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3">Comparativa completa</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="text-left pb-2">Algoritmo</th>
                  <th className="text-right pb-2">Km</th>
                  <th className="text-right pb-2">Ahorro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {([
                  ["original", originalKm],
                  ["nn",       nnKm],
                  ["nn2opt",   nn2optKm],
                ] as [Algorithm, number][]).map(([algo, km]) => (
                  <tr key={algo} className={cn("transition-colors", algorithm === algo && "bg-primary/5")}>
                    <td className="py-1.5 font-medium flex items-center gap-1.5">
                      <span className="inline-block h-2 w-2 rounded-full" style={{ background: ALGO_META[algo].color }} />
                      {ALGO_META[algo].short}
                    </td>
                    <td className="py-1.5 text-right">{km.toFixed(1)}</td>
                    <td className="py-1.5 text-right text-green-600 font-semibold">
                      {algo === "original" ? "—" : `-${pct(originalKm, km)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="bg-muted/40 rounded-lg p-3">
      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">{icon}<span className="text-xs">{label}</span></div>
      <p className="text-base font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function SavingRow({ label, from, to, unit, pctVal }: { label: string; from: string; to: string; unit: string; pctVal: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-muted-foreground w-20">{label}</span>
      <span className="text-muted-foreground">{from}{unit && ` ${unit}`}</span>
      <span>→</span>
      <span className="font-medium">{to}{unit && ` ${unit}`}</span>
      <span className="text-green-600 font-bold w-12 text-right">-{pctVal}%</span>
    </div>
  );
}
