import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Building2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateCustomer } from "@/lib/api/hooks";
import type { CustomerSegment } from "@/mocks/types";
import { SEGMENT_META } from "./customer-health";

const schema = z.object({
  name: z.string().min(3, "Mínimo 3 caracteres"),
  rut: z.string().min(8, "RUT inválido"),
  contact: z.string().min(2, "Requerido"),
  email: z.string().email("Email inválido"),
  phone: z.string().min(8, "Teléfono inválido"),
  city: z.string().min(2, "Requerido"),
  industry: z.string().min(2, "Requerido"),
  segment: z.enum(["estratégico", "recurrente", "ocasional"]),
  paymentDays: z.number().int().positive(),
  creditLimit: z.number().positive("Debe ser mayor a 0"),
  since: z.string().min(1, "Requerido"),
});

type FormData = z.infer<typeof schema>;

const INDUSTRIES = [
  "Comercio mayorista", "Distribución", "Minería", "Agroindustria", "Retail",
  "Alimentos refrigerados", "Construcción", "Textil", "Pesca", "Vitivinicultura",
  "Forestal", "Metalurgia", "Lácteos", "Fruticultura", "Química", "Otro",
];

const CITIES = ["Santiago", "Valparaíso", "Concepción", "La Serena", "Temuco", "Rancagua", "Antofagasta", "Iquique"];

export function CustomerNewPage() {
  const navigate = useNavigate();
  const createCustomer = useCreateCustomer();

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { segment: "recurrente", paymentDays: 30, creditLimit: NaN, since: new Date().toISOString().split("T")[0] },
  });

  const segment = watch("segment");

  async function onSubmit(data: FormData) {
    try {
      const customer = await createCustomer.mutateAsync(data);
      toast.success(`Cliente ${customer.name} creado`);
      navigate(`/customers/${customer.id}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error al crear cliente");
    }
  }

  return (
    <div>
      <Link to="/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ArrowLeft className="h-4 w-4" /> Volver a clientes
      </Link>
      <PageHeader title="Nuevo cliente" subtitle="Registra un cliente en la cartera" />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Datos principales */}
          <div className="lg:col-span-2 space-y-5">
            <Card className="p-6">
              <h2 className="font-semibold text-sm mb-4 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-primary" /> Datos de la empresa
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Razón social *" error={errors.name?.message} className="col-span-2">
                  <Input {...register("name")} placeholder="Comercial Ejemplo S.A." />
                </Field>
                <Field label="RUT *" error={errors.rut?.message}>
                  <Input {...register("rut")} placeholder="12.345.678-9" />
                </Field>
                <Field label="Rubro *" error={errors.industry?.message}>
                  <Select onValueChange={(v) => setValue("industry", v)}>
                    <SelectTrigger><SelectValue placeholder="Selecciona…" /></SelectTrigger>
                    <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Ciudad *" error={errors.city?.message}>
                  <Select onValueChange={(v) => setValue("city", v)}>
                    <SelectTrigger><SelectValue placeholder="Selecciona…" /></SelectTrigger>
                    <SelectContent>{CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Cliente desde *" error={errors.since?.message}>
                  <Input type="date" {...register("since")} />
                </Field>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-semibold text-sm mb-4">Contacto</h2>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Nombre de contacto *" error={errors.contact?.message}>
                  <Input {...register("contact")} placeholder="Juan Pérez" />
                </Field>
                <Field label="Teléfono *" error={errors.phone?.message}>
                  <Input {...register("phone")} placeholder="+562 22001234" />
                </Field>
                <Field label="Email *" error={errors.email?.message} className="col-span-2">
                  <Input type="email" {...register("email")} placeholder="contacto@empresa.cl" />
                </Field>
              </div>
            </Card>
          </div>

          {/* Panel derecho — condiciones comerciales */}
          <div className="space-y-5">
            <Card className="p-6">
              <h2 className="font-semibold text-sm mb-4">Condiciones comerciales</h2>
              <div className="space-y-4">
                <div>
                  <Label className="text-xs font-medium mb-2 block">Segmento *</Label>
                  <div className="space-y-2">
                    {(["estratégico", "recurrente", "ocasional"] as CustomerSegment[]).map((s) => {
                      const m = SEGMENT_META[s];
                      return (
                        <button key={s} type="button" onClick={() => setValue("segment", s)}
                          className={`w-full text-left p-2.5 rounded-lg border-2 text-xs transition-all ${
                            segment === s ? "border-primary" : "border-border hover:border-primary/40"
                          }`}>
                          <span className={`font-semibold px-2 py-0.5 rounded-full ${m.color} ${m.bg}`}>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.segment && <p className="text-xs text-red-500 mt-1">{errors.segment.message}</p>}
                </div>

                <Field label="Plazo de pago *" error={errors.paymentDays?.message}>
                  <Select defaultValue="30" onValueChange={(v) => setValue("paymentDays", Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 días</SelectItem>
                      <SelectItem value="60">60 días</SelectItem>
                      <SelectItem value="90">90 días</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Límite de crédito (CLP) *" error={errors.creditLimit?.message}>
                  <Input type="number" {...register("creditLimit", { valueAsNumber: true })} placeholder="50000000" />
                </Field>
              </div>
            </Card>

            <Button type="submit" className="w-full" disabled={isSubmitting || createCustomer.isPending}>
              {createCustomer.isPending ? "Creando…" : "Crear cliente"}
            </Button>
            <Link to="/customers">
              <Button type="button" variant="outline" className="w-full">Cancelar</Button>
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs font-medium mb-1.5 block">{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
