// src/components/PublicOnlyRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";

/**
 * Wraps auth pages (login/register/forgot-password/reset-password/verify-email).
 * If the user is already authenticated, bounce them to their dashboard.
 */
export default function PublicOnlyRoute() {
  const { status, dashboardPath } = useAuth();

  if (status === "checking") {
    // Render the auth layout but don't flash the form; simplest is to wait.
    return (
      <div className="min-h-screen grid place-items-center text-navy">
        Checking your session…
      </div>
    );
  }

  if (status === "authenticated") {
    return <Navigate to={dashboardPath} replace />;
  }

  return <Outlet />;
}