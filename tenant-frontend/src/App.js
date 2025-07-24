import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";

import Login from "./auth/Login";
import AdminDashBoard from "./pages/AdminDashBoard";
import OwnerDashBoard from "./pages/OwnerDashboard";
import TenantDashBoard from "./pages/TenantDashBoard";
import RegisterPage from "./pages/RegisterPage";
import PaymentHistory from "./pages/PaymentHistory";
import ProfilePage from "./pages/ProfilePage";
import BillsPage from "./pages/BillsPage";
import PaymentsPage from "./pages/PaymentsPage";


import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />

          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Routes */}
            <Route
              path="/admin-dashboard"
              element={
                <ProtectedRoute requiredRoles={["ADMIN"]}>
                  <AdminDashBoard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner-dashboard"
              element={
                <ProtectedRoute requiredRoles={["OWNER"]}>
                  <OwnerDashBoard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tenant-dashboard"
              element={
                <ProtectedRoute requiredRoles={["TENANT"]}>
                  <TenantDashBoard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/bills"
              element={
                <ProtectedRoute requiredRoles={["ADMIN", "OWNER", "TENANT"]}>
                  <BillsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payments"
              element={
                <ProtectedRoute requiredRoles={["ADMIN", "OWNER", "TENANT"]}>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment-history"
              element={
                <ProtectedRoute requiredRoles={["TENANT"]}>
                  <PaymentHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute requiredRoles={["ADMIN", "OWNER", "TENANT"]}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
