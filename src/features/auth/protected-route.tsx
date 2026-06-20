import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./auth-context";
import { canAccess } from "@/lib/auth/access";

export function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace />;
  // Si el rol no puede acceder a la ruta, lo mandamos al dashboard
  if (!canAccess(user.role, location.pathname)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
