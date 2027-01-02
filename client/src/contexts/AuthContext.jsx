// src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authService } from "../services/authService.js";

const AuthContext = createContext(null);

function computeIsAdmin(user) {
  return (
    user?.platformRole === "platform_super_admin" ||
    user?.platformRole === "platform_support_admin"
  );
}

function computeDashboardPath(user) {
  return computeIsAdmin(user) ? "/admin" : "/dashboard";
}

export function AuthProvider({ children }) {
  const [status, setStatus] = useState("checking");
  const [user, setUser] = useState(null);

  const checkSession = useCallback(async () => {
    try {
      const data = await authService.me();
      setUser(data.user ?? data);
      setStatus("authenticated");
      return true;
    } catch {
      setUser(null);
      setStatus("unauthenticated");
      return false;
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    const user = data.user ?? data;
    setUser(user);
    setStatus("authenticated");
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      // Clear local state even if the server call failed (e.g. session expired)
      setUser(null);
      setStatus("unauthenticated");
    }
  }, []);

  const value = {
    status,
    user,
    isAuthenticated: status === "authenticated",
    isLoading: status === "checking",
    isAdmin: computeIsAdmin(user),
    dashboardPath: computeDashboardPath(user),
    login,
    logout,
    refresh: checkSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}