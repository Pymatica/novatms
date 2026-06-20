import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Truck, Loader2 } from "lucide-react";
import { useAuth } from "./auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

const schema = z.object({
  email:    z.string().email("Email inválido"),
  password: z.string().min(1, "Requerido"),
});
type Form = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: "admin@novatms.cl", password: "NovaTMS2026!" },
  });

  const onSubmit = async (data: Form) => {
    setServerError(null);
    try {
      await login(data.email, data.password);
      navigate("/");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Error al iniciar sesión");
    }
  };

  const quickFill = (email: string, password: string) => {
    setValue("email", email);
    setValue("password", password);
  };

  return (
    <div className="min-h-screen grid place-items-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary p-2 text-primary-foreground">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">NovaTMS</h1>
            <p className="text-xs text-muted-foreground">Transportation Management</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" placeholder="usuario@novatms.cl" autoComplete="email" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" type="password" autoComplete="current-password" {...register("password")} />
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>

          {serverError && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-md">{serverError}</p>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Ingresando...</> : "Ingresar"}
          </Button>
        </form>

        <div className="space-y-2">
          <p className="text-xs text-center text-muted-foreground">Acceso rápido (demo)</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Administrador", email: "admin@novatms.cl" },
              { label: "Operador",      email: "operador@novatms.cl" },
              { label: "Planificador",  email: "planificador@novatms.cl" },
              { label: "Finanzas",      email: "finanzas@novatms.cl" },
            ].map((r) => (
              <Button
                key={r.email}
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => quickFill(r.email, "NovaTMS2026!")}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
