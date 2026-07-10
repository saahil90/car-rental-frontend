import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wrap this INSIDE <ProtectedRoute> (i.e. use after login is already required).
// Redirects any logged-in non-Admin user back to the dashboard.
export default function AdminRoute({ children }) {
  const { isAdmin } = useAuth();

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
