import { Routes, Route, Navigate } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";

import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import CustomerRoute from "./components/auth/CustomerRoute.jsx";
import AdminRoute from "./components/auth/AdminRoute.jsx";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute.jsx";

import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Pricing from "./pages/Pricing.jsx";
import PublicProductPage from "./pages/PublicProductPage.jsx";

import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import VerifyEmail from "./pages/auth/VerifyEmail.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";

import AppOverview from "./pages/dashboard/AppOverview.jsx";
import Onboarding from "./pages/dashboard/Onboarding.jsx";
import Receptionist from "./pages/dashboard/Receptionist.jsx";
import PhoneNumbers from "./pages/dashboard/PhoneNumbers.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminBusinesses from "./pages/admin/AdminBusinesses.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";

import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      {/* Public marketing pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/features" element={<PublicProductPage />} />
        <Route path="/how-it-works" element={<PublicProductPage />} />
        <Route path="/industries" element={<PublicProductPage />} />
        <Route path="/integrations" element={<PublicProductPage />} />
      </Route>

      {/* Auth pages — login/register bounce authenticated users */}
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      {/* Auth pages reachable while logged in */}
      <Route element={<AuthLayout />}>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Authenticated area */}
      <Route element={<ProtectedRoute />}>
        {/* Customer dashboard — admins redirected to /admin */}
        <Route element={<CustomerRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<AppOverview />} />
            <Route path="/dashboard/onboarding" element={<Onboarding />} />
            <Route path="/dashboard/receptionist" element={<Receptionist />} />
            <Route
              path="/dashboard/receptionist/configuration"
              element={<Receptionist />}
            />
            <Route
              path="/dashboard/receptionist/voice"
              element={<Receptionist />}
            />
            <Route
              path="/dashboard/receptionist/knowledge"
              element={<Receptionist />}
            />
            <Route
              path="/dashboard/receptionist/instructions"
              element={<Receptionist />}
            />
            <Route
              path="/dashboard/receptionist/test"
              element={<Receptionist />}
            />
            <Route
              path="/dashboard/phone-numbers"
              element={<PhoneNumbers />}
            />
            <Route
              path="/dashboard/phone-numbers/buy"
              element={<PhoneNumbers />}
            />
          </Route>
        </Route>

        {/* Admin console — customers redirected to /dashboard */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/businesses" element={<AdminBusinesses />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>

      {/* Legacy safety net: /app → /dashboard */}
      <Route path="/app/*" element={<Navigate to="/dashboard" replace />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}