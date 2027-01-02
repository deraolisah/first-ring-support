// src/components/ProtectedRoute.jsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

export default function ProtectedRoute() {
  const location = useLocation();
  const { status } = useAuth();

  if (status === "checking") {
    return (
      <div className="min-h-screen grid place-items-center text-navy">
        Checking your session…
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}