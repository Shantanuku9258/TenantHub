import React, { createContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode"; // named import

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const decodeAndSetUser = (token) => {
    try {
      if (!token) {
        setUser(null);
        return;
      }
      
      const decoded = jwtDecode(token);
      setUser({
        email: decoded.sub,
        role: decoded.role,
      });
    } catch (e) {
      console.error("Invalid token", e);
      logout();
    }
  };

  useEffect(() => {
    decodeAndSetUser(token);
    setIsLoading(false);
  }, [token]);

  const login = (token) => {
    try {
      // Store token first
      localStorage.setItem('token', token);
      setToken(token);
      
      // Decode and set user
      const decoded = jwtDecode(token);
      const userData = {
        email: decoded.sub,
        role: decoded.role
      };
      
      setUser(userData);
      
      // Store additional user info
      localStorage.setItem('email', decoded.sub);
      localStorage.setItem('role', decoded.role);
      
      console.log("AuthContext: User logged in successfully", userData);
    } catch (error) {
      console.error('Error in AuthContext login:', error);
      logout();
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    setToken(null);
    setUser(null);
    console.log("AuthContext: User logged out");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{ 
        token, 
        user, 
        login, 
        logout, 
        isAuthenticated: !!token && !!user,
        isLoading 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
