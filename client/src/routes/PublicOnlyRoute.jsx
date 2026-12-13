import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingState from "../components/LoadingState.jsx";
import { useAuth } from "../hooks/useAuth.js";

export default function PublicOnlyRoute() {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <main className="mx-auto w-full max-w-3xl px-5 py-12"><LoadingState label="Checking session" /></main>;
  }

  if (user) {
    return <Navigate to={location.state?.from ?? "/"} replace />;
  }

  return <Outlet />;
}
