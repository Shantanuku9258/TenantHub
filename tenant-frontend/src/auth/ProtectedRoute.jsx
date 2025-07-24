import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children, requiredRoles = [] }) {
  const { isAuthenticated, user, isLoading } = useContext(AuthContext);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // ✅ FIXED: Check correct user.role
  if (
    requiredRoles.length > 0 &&
    (!user || !requiredRoles.includes(user.role))
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
