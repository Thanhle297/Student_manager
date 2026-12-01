import { Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Forbidden } from "../pages/Forbidden";
import type { Role } from "../types";

/** Ẩn route theo vai trò chỉ để thân thiện; quyền thật do backend kiểm tra. */
export function RoleRoute({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Forbidden />;
  return <Outlet />;
}
