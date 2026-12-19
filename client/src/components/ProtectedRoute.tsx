import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import type { ApiUser } from "@/lib/api";

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: Array<ApiUser["role"]>;
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#EAE4D8] border-t-[#173D32]" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#5E6258]">
            Loading DineDesk...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#967C48]">
          Access Restricted
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#173D32]">
          Insufficient Permissions
        </h1>
        <p className="mt-4 text-sm text-[#5E6258]">
          Your current account role ({user.role}) does not have access to this workspace.
          Please sign in with an authorized account.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
