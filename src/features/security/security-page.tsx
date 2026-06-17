import { Check, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUsers } from "@/lib/api/hooks";
import type { User } from "@/mocks/types";

const ROLE_LABEL: Record<string, string> = { super_admin: "Super Admin", operador: "Operador", planificador: "Planificador" };

// Matriz de permisos (lectura/escritura) por rol y módulo.
const MODULES = ["Órdenes", "Viajes", "Tarifas", "Facturación", "Flota", "Configuración"];
const PERMISSIONS: Record<string, Record<string, "rw" | "r" | "-">> = {
  super_admin: { "Órdenes": "rw", "Viajes": "rw", "Tarifas": "rw", "Facturación": "rw", "Flota": "rw", "Configuración": "rw" },
  operador: { "Órdenes": "rw", "Viajes": "rw", "Tarifas": "r", "Facturación": "r", "Flota": "r", "Configuración": "-" },
  planificador: { "Órdenes": "rw", "Viajes": "rw", "Tarifas": "r", "Facturación": "-", "Flota": "r", "Configuración": "-" },
};

export function SecurityPage() {
  const { data: users = [] } = useUsers();

  const userCols: Column<User>[] = [
    { key: "name", header: "Usuario", render: (u) => <span className="font-medium">{u.name}</span> },
    { key: "email", header: "Email", render: (u) => <span className="text-muted-foreground">{u.email}</span> },
    { key: "role", header: "Rol", render: (u) => <StatusBadge status={u.role === "super_admin" ? "alta" : u.role === "operador" ? "media" : "baja"} /> },
  ];

  return (
    <div>
      <PageHeader title="Seguridad y Permisos" subtitle="Usuarios y matriz de roles" />
      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold text-sm mb-3">Usuarios</h3>
          <DataTable columns={userCols} rows={users} />
        </div>
        <Card className="p-4">
          <h3 className="font-semibold text-sm mb-3">Matriz de permisos</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  {Object.keys(PERMISSIONS).map((r) => <TableHead key={r} className="text-center">{ROLE_LABEL[r]}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {MODULES.map((m) => (
                  <TableRow key={m}>
                    <TableCell className="font-medium">{m}</TableCell>
                    {Object.keys(PERMISSIONS).map((r) => (
                      <TableCell key={r} className="text-center"><Perm level={PERMISSIONS[r][m]} /></TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground mt-3">rw = lectura/escritura · r = solo lectura · — = sin acceso</p>
        </Card>
      </div>
    </div>
  );
}

function Perm({ level }: { level: "rw" | "r" | "-" }) {
  if (level === "rw") return <Check className="h-4 w-4 text-green-600 inline" />;
  if (level === "r") return <span className="text-xs font-medium text-amber-600">solo lec.</span>;
  return <X className="h-4 w-4 text-muted-foreground inline" />;
}
