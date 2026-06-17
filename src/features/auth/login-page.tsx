import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Truck } from "lucide-react";
import { useAuth } from "./auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

const schema = z.object({ email: z.string().email("Email inválido"), password: z.string().min(1, "Requerido") });
type Form = z.infer<typeof schema>;

const quick = [
  { email: "admin@tms.local", label: "Super Admin" },
  { email: "operador@tms.local", label: "Operador" },
  { email: "planificador@tms.local", label: "Planificador" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema), defaultValues: { email: "", password: "Admin123*" },
  });
  const onSubmit = (data: Form) => { if (login(data.email)) navigate("/"); };
  const quickLogin = (email: string) => { setValue("email", email); if (login(email)) navigate("/"); };

  return (
    <div className="min-h-screen grid place-items-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary p-2 text-primary-foreground"><Truck className="h-6 w-6" /></div>
          <div><h1 className="text-xl font-bold">NovaTMS</h1><p className="text-xs text-muted-foreground">Transportation Management</p></div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" placeholder="usuario@tms.local" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" type="password" {...register("password")} />
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>
          <Button type="submit" className="w-full">Ingresar</Button>
        </form>
        <div className="space-y-2">
          <p className="text-xs text-center text-muted-foreground">Acceso rápido (demo)</p>
          <div className="grid grid-cols-3 gap-2">
            {quick.map((q) => (
              <Button key={q.email} variant="outline" size="sm" className="text-xs" onClick={() => quickLogin(q.email)}>{q.label}</Button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
