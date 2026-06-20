import { Check, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUsers } from "@/lib/api/hooks";
import type { User } from "@/mocks/types";

const ROLE_LABEL: Record<string, string> = { admin: "Administrador", operador: "Operador", planificador: "Planificador", finanzas: "Finanzas" };

// Matriz de permisos por rol y módulo (alineada con el RBAC del backend).
const MODULES = ["Operación", "Planificación", "Flota", "Comercial", "Finanzas", "Reportes", "Auditoría"];
const PERMISSIONS: Record<string, Record<string, "rw" | "r" | "-">> = {
  admin:        { "Operación": "rw", "Planificación": "rw", "Flota": "rw", "Comercial": "rw", "Finanzas": "rw", "Reportes": "rw", "Auditoría": "rw" },
  operador:     { "Operación": "rw", "Planificación": "-",  "Flota": "-",  "Comercial": "r",  "Finanzas": "-",  "Reportes": "-",  "Auditoría": "-" },
  planificador: { "Operación": "r",  "Planificación": "rw", "Flota": "rw", "Comercial": "r",  "Finanzas": "-",  "Reportes": "-",  "Auditoría": "-" },
  finanzas:     { "Operación": "-",  "Planificación": "-",  "Flota": "-",  "Comercial": "rw", "Finanzas": "rw", "Reportes": "rw", "Auditoría": "-" },
};

export function SecurityPage() {
  const { data: users = [] } = useUsers();

  const userCols: Column<User>[] = [
    { key: "name", header: "Usuario", render: (u) => <span className="font-medium">{u.name}</span> },
    { key: "email", header: "Email", render: (u) => <span className="text-muted-foreground">{u.email}</span> },
    { key: "role", header: "Rol", render: (u) => <span className="text-sm font-medium">{ROLE_LABEL[u.role] ?? u.role}</span> },
  ];

  return (
    <div>
      <PageHeader title="Seguridad y Permisos" subtitle="Usuarios y matriz de roles" />
      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold text-sm mb-3">Usuarios</h3>
          <DataTable columns={userCols} rows={users} pageSize={10} noun="usuarios" />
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
