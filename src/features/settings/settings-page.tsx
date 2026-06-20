import { useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme/theme-provider";
import { useCompany } from "@/lib/api/hooks";

export function SettingsPage() {
  const { theme, toggle } = useTheme();
  const { data: company } = useCompany();
  const [prefs, setPrefs] = useState({ alertas: true, emailDiario: false, modoCompacto: false });
  const togglePref = (k: keyof typeof prefs) => setPrefs((p) => ({ ...p, [k]: !p[k] }));

  return (
    <div>
      <PageHeader title="Configuración" subtitle="Preferencias del sistema" />
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Empresa</h3>
          <Row label="Razón social" value={company?.name ?? "—"} />
          <Row label="RUT" value={company?.rut ?? "—"} />
          <Separator />
          <h3 className="font-semibold text-sm pt-2">Sucursales</h3>
          {(company?.branches ?? []).map((b) => (
            <Row key={b.id} label={b.name} value={b.city} />
          ))}
        </Card>

        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">Apariencia</h3>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Tema {theme === "dark" ? "oscuro" : "claro"}</span>
              <Button variant="outline" size="sm" onClick={toggle} className="gap-2">
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                Cambiar
              </Button>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">Preferencias</h3>
            <Toggle label="Alertas en tiempo real" on={prefs.alertas} onClick={() => togglePref("alertas")} />
            <Toggle label="Resumen diario por email" on={prefs.emailDiario} onClick={() => togglePref("emailDiario")} />
            <Toggle label="Modo compacto de tablas" on={prefs.modoCompacto} onClick={() => togglePref("modoCompacto")} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span><span className="font-medium text-right">{value}</span>
    </div>
  );
}

function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <button onClick={onClick} role="switch" aria-checked={on}
        className={`relative h-5 w-9 rounded-full transition-colors ${on ? "bg-primary" : "bg-muted"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${on ? "translate-x-4" : "translate-x-0.5"}`} />
      </button>
    </div>
  );
}
