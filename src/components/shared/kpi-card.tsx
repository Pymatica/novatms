import { Card } from "@/components/ui/card";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Kpi } from "@/mocks/types";

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const up = kpi.trend >= 0;
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{kpi.label}</p>
      <div className="flex items-baseline gap-2 mt-2">
        <span className="text-2xl font-bold">{kpi.unit === "$" ? "$" : ""}{kpi.value.toLocaleString("es-CL")}{kpi.unit !== "$" ? kpi.unit : ""}</span>
        <span className={cn("flex items-center text-xs font-medium", up ? "text-green-600" : "text-red-600")}>
          {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(kpi.trend)}%
        </span>
      </div>
      {kpi.target && <p className="text-xs text-muted-foreground mt-1">Meta: {kpi.target}{kpi.unit}</p>}
    </Card>
  );
}
