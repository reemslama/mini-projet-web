import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import type { AppRole } from "../models/arena.models";
import { useAuth } from "./auth";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, isAuthenticated } = useAuth();
  const location = useLocation();
  if (!ready) return null;
  if (!isAuthenticated) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }
  return <>{children}</>;
}

export function RequireRole({
  roles,
  children,
}: {
  roles: AppRole[];
  children: ReactNode;
}) {
  const { ready, isAuthenticated, hasRole } = useAuth();
  const location = useLocation();
  if (!ready) return null;
  if (!isAuthenticated) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }
  if (!hasRole(...roles)) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/forbidden?returnUrl=${returnUrl}`} replace />;
  }
  return <>{children}</>;
}
