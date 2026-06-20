import { useNavigate } from "react-router-dom";
import { Compass, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="grid place-items-center py-24 text-center">
      <Compass className="h-12 w-12 text-muted-foreground/40 mb-4" />
      <p className="text-3xl font-bold">404</p>
      <h1 className="text-lg font-semibold mt-1">Página no encontrada</h1>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm">
        La ruta que buscas no existe o fue movida. Revisa el menú lateral o vuelve al inicio.
      </p>
      <div className="flex gap-2 mt-5">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" />Volver
        </Button>
        <Button onClick={() => navigate("/")}>Ir al Dashboard</Button>
      </div>
    </div>
  );
}
