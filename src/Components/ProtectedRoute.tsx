import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import { Role } from "../interfaces/Auth";
import { getStartPage } from "../Context/SettingsContext";

export const ProtectedRoute = ({ roles }: { roles?: Role[] }) => {
  const { isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // نفتكر هو كان رايح فين عشان نرجّعه بعد الدخول
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !hasRole(...roles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

/** صفحات الدخول والتسجيل: لو المستخدم داخل بالفعل نوديه الداشبورد */
export const GuestRoute = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to={getStartPage()} replace /> : <Outlet />;
};
