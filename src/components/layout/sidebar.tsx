import { NavLink } from "react-router-dom";
import { LayoutDashboard, Package, Route, MapPin, Radar, Truck, Container, Building2, Users, Receipt, Wrench, Fuel, Disc, Coins, TriangleAlert, Building, Tags, ScrollText, BarChart3, Settings, ShieldCheck, History, Waypoints, Zap, ChevronLeft, Banknote, Gavel } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { canAccess } from "@/lib/auth/access";

const NAV = [
  { group: "Principal", items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }] },
  { group: "Operaciones", items: [
    { to: "/orders", label: "Órdenes", icon: Package, end: false },
    { to: "/trips", label: "Viajes", icon: Route, end: false },
    { to: "/planning", label: "Planificación", icon: Waypoints, end: false },
    { to: "/tendering", label: "Licitaciones", icon: Gavel, end: false },
    { to: "/optimization", label: "Optimización", icon: Zap, end: false },
    { to: "/tracking", label: "Tracking", icon: MapPin, end: false },
    { to: "/incidents", label: "Incidencias", icon: TriangleAlert, end: false },
  ]},
  { group: "Torre de Control", items: [{ to: "/control-tower", label: "Torre de Control", icon: Radar, end: false }] },
  { group: "Administración", items: [
    { to: "/customers", label: "Clientes", icon: Building2, end: false },
    { to: "/carriers", label: "Transportistas", icon: Building, end: false },
    { to: "/vehicles", label: "Vehículos", icon: Container, end: false },
    { to: "/drivers", label: "Conductores", icon: Users, end: false },
  ]},
  { group: "Comercial", items: [
    { to: "/rates", label: "Tarifas", icon: Tags, end: false },
    { to: "/contracts", label: "Contratos", icon: ScrollText, end: false },
  ]},
  { group: "Finanzas", items: [
    { to: "/invoices",      label: "Facturación",    icon: Receipt,   end: false },
    { to: "/liquidations",  label: "Liquidaciones",  icon: Banknote,  end: false },
  ]},
  { group: "Flota", items: [
    { to: "/maintenance", label: "Mantenimiento", icon: Wrench, end: false },
    { to: "/fuel", label: "Combustible", icon: Fuel, end: false },
    { to: "/tires", label: "Neumáticos", icon: Disc, end: false },
    { to: "/tolls", label: "Peajes", icon: Coins, end: false },
  ]},
  { group: "Sistema", items: [
    { to: "/reports", label: "Reportería / BI", icon: BarChart3, end: false },
    { to: "/settings", label: "Configuración", icon: Settings, end: false },
    { to: "/security", label: "Seguridad", icon: ShieldCheck, end: false },
    { to: "/audit", label: "Auditoría", icon: History, end: false },
  ]},
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user } = useAuth();
  const role = user?.role;
  // Filtra items y grupos vacíos según el rol
  const nav = NAV
    .map((g) => ({ ...g, items: g.items.filter((it) => canAccess(role, it.to)) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className={cn("flex flex-col border-r bg-card transition-all duration-200", collapsed ? "w-16" : "w-60")}>
      <div className="flex items-center gap-2 h-14 px-4 border-b">
        <div className="rounded bg-primary p-1.5 text-primary-foreground"><Truck className="h-4 w-4" /></div>
        {!collapsed && <span className="font-bold">NovaTMS</span>}
      </div>
      <nav className="flex-1 overflow-y-auto py-4 space-y-4">
        {nav.map((g) => (
          <div key={g.group}>
            {!collapsed && <p className="px-4 mb-1 text-xs font-medium uppercase text-muted-foreground">{g.group}</p>}
            {g.items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 px-4 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50",
                  collapsed && "justify-center px-0",
                )} title={collapsed ? it.label : undefined}>
                <it.icon className="h-4 w-4 shrink-0" />{!collapsed && it.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <Button variant="ghost" size="sm" onClick={onToggle} className="m-2">
        <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
        {!collapsed && <span className="ml-2">Colapsar</span>}
      </Button>
    </aside>
  );
}
