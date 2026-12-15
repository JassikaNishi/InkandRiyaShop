
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

const API = "http://localhost:5000/api";

function AdminProtectedRoute() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      try {
        const response = await fetch(`${API}/admin/auth/me`, {
          method: "GET",
          credentials: "include",
        });

        if (active) {
          setAuthorized(response.ok);
        }
      } catch (error) {
        if (active) {
          setAuthorized(false);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return <main>Checking admin access...</main>;
  }

  if (!authorized) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}

export default AdminProtectedRoute;
