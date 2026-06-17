import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const LABELS: Record<string, string> = {
  "": "Dashboard", orders: "Órdenes", new: "Nueva orden", trips: "Viajes",
  tracking: "Tracking", "control-tower": "Torre de Control",
  planning: "Planificación", optimization: "Optimización",
  vehicles: "Vehículos", customers: "Clientes", drivers: "Conductores",
  invoices: "Facturación",
  maintenance: "Mantenimiento", fuel: "Combustible", tires: "Neumáticos", tolls: "Peajes",
  incidents: "Incidencias", carriers: "Transportistas",
  rates: "Tarifas", contracts: "Contratos",
  reports: "Reportería / BI", settings: "Configuración", security: "Seguridad", audit: "Auditoría",
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  const crumbs = [{ to: "/", label: "Dashboard" }];
  let acc = "";
  for (const p of parts) { acc += `/${p}`; crumbs.push({ to: acc, label: LABELS[p] ?? p }); }
  return (
    <nav className="flex items-center gap-1 text-sm text-muted-foreground">
      {crumbs.map((c, i) => (
        <span key={c.to} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" />}
          <Link to={c.to} className="hover:text-foreground">{c.label}</Link>
        </span>
      ))}
    </nav>
  );
}
