import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Loader2, MapPin, Package, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useCustomers, useCreateOrder, useOrderQuote } from "@/lib/api/hooks";
import { orderSchema, type OrderFormData, KNOWN_CITIES, CITY_COORDS } from "./order-schema";
import { LocationPickerDialog } from "./location-picker-dialog";
import { cn } from "@/lib/utils";

const CHILE_CENTER: [number, number] = [-33.45, -71.0];

const STEPS = [
  { label: "Cliente & Ruta", icon: MapPin },
  { label: "Carga", icon: Package },
  { label: "Resumen", icon: FileText },
];

const STEP1_FIELDS = ["customerId", "originAddress", "originCity", "destinationAddress", "destinationCity", "plannedDate"] as const;
const STEP2_FIELDS = ["cargoDescription", "weightKg", "volumeM3", "units"] as const;

export function OrderNewPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [picker, setPicker] = useState<null | "origin" | "destination">(null);
  const { data: customers = [] } = useCustomers();
  const createOrder = useCreateOrder();

  const { register, handleSubmit, trigger, watch, setValue, formState: { errors } } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerId: "", originAddress: "", originCity: "", destinationAddress: "", destinationCity: "",
      plannedDate: "", cargoDescription: "",
      weightKg: NaN, volumeM3: NaN, units: NaN,
    },
  });

  const watched = watch();
  const selectedCustomer = customers.find((c) => c.id === watched.customerId);

  const quoteInput = useMemo(() => {
    const w = Number(watched.weightKg);
    if (!watched.originCity || !watched.destinationCity || !w || isNaN(w)) return null;
    return { originCity: watched.originCity, destinationCity: watched.destinationCity, weightKg: w };
  }, [watched.originCity, watched.destinationCity, watched.weightKg]);

  const { data: quote, isFetching: quoting } = useOrderQuote(quoteInput);
  const costEstimate = quote
    ? { freight: quote.freight, tolls: quote.tolls, fuel: quote.fuel, other: quote.other, total: quote.total }
    : null;

  const goNext = async () => {
    const fields = step === 0 ? STEP1_FIELDS : STEP2_FIELDS;
    const ok = await trigger(fields);
    if (ok) setStep((s) => s + 1);
  };

  const onSubmit = async (data: OrderFormData) => {
    if (!selectedCustomer) return;
    if (!costEstimate) { toast.error("Esperando el cálculo de la tarifa…"); return; }
    try {
      const order = await createOrder.mutateAsync({
        ...data, customerName: selectedCustomer.name,
        cost: costEstimate, rateId: quote?.rateId ?? undefined,
      });
      toast.success(`Orden ${order.code} creada exitosamente`);
      navigate(`/orders/${order.id}`);
    } catch {
      toast.error("Error al crear la orden");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/orders")}>
          <ArrowLeft className="h-4 w-4 mr-1" />Volver
        </Button>
      </div>
      <PageHeader title="Nueva Orden de Transporte" subtitle="Completa los datos para crear la orden" />

      {/* Stepper horizontal */}
      <div className="flex items-center mb-6 bg-card border rounded-xl p-4">
        {STEPS.map(({ label, icon: Icon }, i) => (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              className={cn("flex items-center gap-2 group", i < step && "cursor-pointer")}
            >
              <div className={cn(
                "h-9 w-9 rounded-full grid place-items-center shrink-0 border-2 transition-colors",
                i < step ? "bg-primary border-primary text-primary-foreground" :
                i === step ? "border-primary bg-primary text-primary-foreground shadow-md" :
                "border-muted-foreground/30 bg-muted text-muted-foreground",
              )}>
                {i < step ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span className={cn(
                "text-sm font-medium hidden sm:inline",
                i === step ? "text-foreground" : i < step ? "text-primary" : "text-muted-foreground",
              )}>{label}</span>
            </button>
            {i < STEPS.length - 1 && <Separator className={cn("flex-1 mx-4", i < step ? "bg-primary" : "bg-border")} />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex-1">
        {/* Step 0: Cliente & Ruta */}
        {step === 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-6 lg:col-span-2 space-y-5">
              <h3 className="font-semibold">Cliente y ruta de transporte</h3>

              <Field label="Cliente" error={errors.customerId?.message}>
                <Select value={watched.customerId} onValueChange={(v) => setValue("customerId", v, { shouldValidate: true })}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Selecciona el cliente" /></SelectTrigger>
                  <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Ciudad de origen" error={errors.originCity?.message}>
                  <Select value={watched.originCity} onValueChange={(v) => setValue("originCity", v, { shouldValidate: true })}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Ciudad origen" /></SelectTrigger>
                    <SelectContent>{KNOWN_CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Ciudad de destino" error={errors.destinationCity?.message}>
                  <Select value={watched.destinationCity} onValueChange={(v) => setValue("destinationCity", v, { shouldValidate: true })}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Ciudad destino" /></SelectTrigger>
                    <SelectContent>{KNOWN_CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>

              <Field label="Dirección de recogida (origen)" error={errors.originAddress?.message}>
                <div className="flex gap-2">
                  <Input className="h-9" placeholder="Ej: Av. Las Industrias 1200, Bodega 3" {...register("originAddress")} />
                  <Button type="button" variant="outline" className="h-9 shrink-0" onClick={() => setPicker("origin")}>
                    <MapPin className="h-4 w-4 mr-1" />Mapa
                  </Button>
                </div>
              </Field>
              <Field label="Dirección de entrega (destino)" error={errors.destinationAddress?.message}>
                <div className="flex gap-2">
                  <Input className="h-9" placeholder="Ej: Calle Los Aromos 450, Galpón B" {...register("destinationAddress")} />
                  <Button type="button" variant="outline" className="h-9 shrink-0" onClick={() => setPicker("destination")}>
                    <MapPin className="h-4 w-4 mr-1" />Mapa
                  </Button>
                </div>
              </Field>
              <Field label="Fecha planificada de entrega" error={errors.plannedDate?.message}>
                <Input className="h-9" type="date" {...register("plannedDate")} />
              </Field>
            </Card>

            {/* Panel de vista previa */}
            <Card className="p-5 h-fit">
              <h4 className="font-semibold text-sm mb-4 text-muted-foreground uppercase tracking-wide">Vista previa</h4>
              <div className="space-y-3">
                <PreviewRow label="Cliente" value={selectedCustomer?.name} placeholder="Sin seleccionar" />
                <PreviewRow label="Origen" value={watched.originCity ? `${watched.originCity}${watched.originAddress ? ` · ${watched.originAddress}` : ""}` : undefined} placeholder="Sin especificar" />
                <PreviewRow label="Destino" value={watched.destinationCity ? `${watched.destinationCity}${watched.destinationAddress ? ` · ${watched.destinationAddress}` : ""}` : undefined} placeholder="Sin especificar" />
                <PreviewRow label="Entrega" value={watched.plannedDate || undefined} placeholder="Sin fecha" />
              </div>
              {watched.originCity && watched.destinationCity && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground">Ruta detectada</p>
                  <p className="text-sm font-medium mt-1">{watched.originCity} → {watched.destinationCity}</p>
                  <p className="text-xs text-muted-foreground mt-1">El costo se calculará en el siguiente paso</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Step 1: Carga */}
        {step === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-6 lg:col-span-2 space-y-5">
              <h3 className="font-semibold">Datos de la carga</h3>

              <Field label="Descripción de la carga" error={errors.cargoDescription?.message}>
                <textarea
                  className="w-full min-h-[90px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 placeholder:text-muted-foreground resize-none"
                  placeholder="Ej: Electrodomésticos paletizados — manejo cuidadoso"
                  {...register("cargoDescription")}
                />
              </Field>

              <div className="grid grid-cols-3 gap-4">
                <Field label="Peso total (kg)" error={errors.weightKg?.message}>
                  <Input className="h-9" type="number" min="1" placeholder="8000" {...register("weightKg", { valueAsNumber: true })} />
                </Field>
                <Field label="Volumen (m³)" error={errors.volumeM3?.message}>
                  <Input className="h-9" type="number" min="0.1" step="0.1" placeholder="24" {...register("volumeM3", { valueAsNumber: true })} />
                </Field>
                <Field label="Bultos / unidades" error={errors.units?.message}>
                  <Input className="h-9" type="number" min="1" placeholder="12" {...register("units", { valueAsNumber: true })} />
                </Field>
              </div>
            </Card>

            {/* Estimador de costo en tiempo real */}
            <Card className="p-5 h-fit">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Costo estimado</h4>
                {quoting && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
              {costEstimate ? (
                <div className="space-y-2">
                  {quote && (
                    <div className={cn("mb-3 px-2.5 py-1.5 rounded-md text-xs font-medium",
                      quote.matched ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700")}>
                      {quote.matched
                        ? `Tarifa ${quote.rateCode} aplicada · ${quote.distanceKm} km @ $${quote.pricePerKm.toLocaleString("es-CL")}/km`
                        : `Sin tarifa para esta ruta · estimación (${quote.distanceKm} km)`}
                    </div>
                  )}
                  <CostLine label="Flete base" value={costEstimate.freight} />
                  <CostLine label="Peajes" value={costEstimate.tolls} />
                  <CostLine label="Combustible" value={costEstimate.fuel} />
                  <CostLine label="Otros" value={costEstimate.other} />
                  <Separator className="my-2" />
                  <CostLine label="Total estimado" value={costEstimate.total} bold />
                  <p className="text-xs text-muted-foreground mt-3">Calculado desde la tarifa vigente (Transportation Charge Management).</p>
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <Package className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  Ingresa el peso para ver la estimación
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Step 2: Resumen */}
        {step === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-6 lg:col-span-2 space-y-5">
              <h3 className="font-semibold">Resumen de la orden</h3>
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                <SummaryBlock label="Cliente" value={selectedCustomer?.name ?? "—"} />
                <SummaryBlock label="Fecha de entrega" value={watched.plannedDate || "—"} />
                <SummaryBlock label="Origen" value={`${watched.originCity} · ${watched.originAddress}`} />
                <SummaryBlock label="Destino" value={`${watched.destinationCity} · ${watched.destinationAddress}`} />
                <SummaryBlock label="Carga" value={watched.cargoDescription} />
                <SummaryBlock label="Peso / Volumen / Bultos" value={`${Number(watched.weightKg).toLocaleString("es-CL")} kg · ${watched.volumeM3} m³ · ${watched.units} uds`} />
              </div>
              <Separator />
              <p className="text-xs text-muted-foreground">La orden se creará en estado <strong>Pendiente</strong>. Asigna vehículo y conductor para iniciar el despacho.</p>
            </Card>

            <Card className="p-5 h-fit space-y-3">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Costo total</h4>
              {costEstimate ? (
                <>
                  <CostLine label="Flete" value={costEstimate.freight} />
                  <CostLine label="Peajes" value={costEstimate.tolls} />
                  <CostLine label="Combustible" value={costEstimate.fuel} />
                  <CostLine label="Otros" value={costEstimate.other} />
                  <Separator />
                  <CostLine label="Total" value={costEstimate.total} bold />
                </>
              ) : <p className="text-sm text-muted-foreground">Sin estimación disponible</p>}
            </Card>
          </div>
        )}

        {picker && (
          <LocationPickerDialog
            open
            onOpenChange={(o) => !o && setPicker(null)}
            title={picker === "origin" ? "Dirección de recogida (origen)" : "Dirección de entrega (destino)"}
            center={CITY_COORDS[picker === "origin" ? watched.originCity : watched.destinationCity] ?? CHILE_CENTER}
            onSelect={(addr) => setValue(picker === "origin" ? "originAddress" : "destinationAddress", addr, { shouldValidate: true })}
          />
        )}

        {/* Navegación de pasos */}
        <div className="flex justify-between mt-5">
          <Button type="button" variant="outline" onClick={() => step > 0 ? setStep((s) => s - 1) : navigate("/orders")} disabled={createOrder.isPending}>
            <ArrowLeft className="h-4 w-4 mr-1" />{step === 0 ? "Cancelar" : "Anterior"}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={goNext}>
              Siguiente<ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button type="submit" disabled={createOrder.isPending}>
              {createOrder.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
              Crear orden
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function PreviewRow({ label, value, placeholder }: { label: string; value?: string; placeholder: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-sm mt-0.5", value ? "font-medium" : "text-muted-foreground/50 italic")}>{value ?? placeholder}</p>
    </div>
  );
}

function SummaryBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
      <p className="text-sm mt-1 font-medium">{value}</p>
    </div>
  );
}

function CostLine({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={cn("flex justify-between text-sm", bold ? "font-bold text-foreground" : "text-muted-foreground")}>
      <span>{label}</span><span>${value.toLocaleString("es-CL")}</span>
    </div>
  );
}
