// src/components/CustomerRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

/**
 * Guarantees that only non-admin authenticated users reach /app/* routes.
 * Admins are redirected to /admin.
 */
export default function CustomerRoute() {
  const { isAdmin } = useAuth();

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}