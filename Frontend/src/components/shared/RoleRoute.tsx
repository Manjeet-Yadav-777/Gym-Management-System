import { Navigate, Outlet } from "react-router-dom";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import type { UserRole } from "@/features/auth/types";

export function RoleRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { data: me, isLoading } = useCurrentUser();

  if (isLoading || !me?.user) {
    return null;
  }

  if (!allowedRoles.includes(me.user.role)) {
    const fallback = me.user.role === "SUPER_ADMIN" ? "/admin" : "/";
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
