import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

export default function ProtectedRoute({ children }) {
  const [isAuth, setIsAuth] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(`${API}/me`, {
          credentials: "include",
        });

        // Only trust a real JSON user object. If VITE_API_URL is missing/wrong,
        // the request lands on the Vercel site itself and returns index.html
        // with status 200 — that must NOT count as logged in.
        let me = null;
        if (res.ok) {
          try {
            me = await res.json();
          } catch {
            me = null;
          }
        }

        if (me && me.role) {
          // Keep role/username in sync for the sidebar (Layout.jsx).
          localStorage.setItem("role", me.role);
          if (me.username) localStorage.setItem("username", me.username);
          // Server decides inventory access (admin / simanta / Revathi / "Inventory access" switch)
          localStorage.setItem("inventory", me.inventory ? "1" : "0");
          setIsAuth(true);
        } else {
          setIsAuth(false);
        }
      } catch {
        setIsAuth(false);
      }
    };

    checkAuth();
  }, []);

  if (isAuth === null) {
    return (
      <div className="flex items-center justify-center h-screen">
        Loading...
      </div>
    );
  }

  if (!isAuth) return <Navigate to="/login" />;

  return <>{children}</>;
}