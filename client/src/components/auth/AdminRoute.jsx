// src/components/AdminRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

export default function AdminRoute() {
  const { user, isAdmin } = useAuth();

  // Parent ProtectedRoute already verifies authentication, so if we're
  // here and user is somehow null, treat it as an auth failure.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet context={{ user }} />;
}