import { Search, LogOut } from "lucide-react";
import { Breadcrumbs } from "./breadcrumbs";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./notification-bell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";
import { useBranch } from "@/lib/branch-context";
import { useCompany } from "@/lib/api/hooks";
import { useNavigate } from "react-router-dom";

const ROLE_LABEL: Record<string, string> = { admin: "Administrador", operador: "Operador", planificador: "Planificador", finanzas: "Finanzas" };

export function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: company } = useCompany();
  const { branch, setBranch } = useBranch();
  const branches = company?.branches ?? [];
  const initials = user?.name.split(" ").map((n) => n[0]).join("").slice(0, 2) ?? "U";
  return (
    <header className="flex items-center gap-4 h-14 px-4 border-b bg-card">
      <Breadcrumbs />
      <div className="flex-1" />
      <div className="relative hidden md:block w-64">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar…" className="pl-8 h-9" />
      </div>
      {branches.length > 0 && (
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="w-40 h-9 hidden lg:flex"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las sucursales</SelectItem>
            {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <NotificationBell />
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="gap-2 px-2">
            <Avatar className="h-7 w-7"><AvatarFallback className="text-xs">{initials}</AvatarFallback></Avatar>
            <span className="hidden sm:flex flex-col items-start leading-tight">
              <span className="text-sm font-medium">{user?.name}</span>
              <span className="text-xs text-muted-foreground">{ROLE_LABEL[user?.role ?? ""]}</span>
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => { logout(); navigate("/login"); }}>
            <LogOut className="h-4 w-4 mr-2" />Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
