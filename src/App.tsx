import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuthStatus } from "./api/hooks";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Admin from "./pages/Admin";

export default function App() {
  const { data, isError } = useAuthStatus();
  const [isAuthenticated, setAuth] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("token");

  useEffect(() => {
    if (data) {
      const authenticated = !!data.authenticated || !!data.is_authenticated;
      setAuth(authenticated);
      if (!authenticated) {
        localStorage.removeItem("token");
        localStorage.removeItem("conversationId");
      }
    }
    if (isError) {
      setAuth(false);
      localStorage.removeItem("token");
      localStorage.removeItem("conversationId");
    }
  }, [data, isError]);

  useEffect(() => {
    if (isAuthenticated === false && !hasToken && location.pathname === "/") {
      navigate("/login", { replace: true });
    }
    if (isAuthenticated && (location.pathname === "/login" || location.pathname === "/signup")) {
      navigate("/", { replace: true });
    }
    if (isAuthenticated === false && hasToken) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate, location.pathname, hasToken]);

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Login
            onLoginSuccess={() => {
              setAuth(true);
              navigate("/");
            }}
          />
        }
      />
      <Route
        path="/signup"
        element={<Signup />}
      />
      <Route
        path="/"
        element={
          (isAuthenticated || hasToken) ? <Home /> : <Navigate to="/login" replace />
        }
      />
      <Route
        path="/admin"
        element={(isAuthenticated || hasToken) ? <Admin /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}
