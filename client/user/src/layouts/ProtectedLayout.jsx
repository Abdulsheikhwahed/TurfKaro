import { Navigate, Outlet } from "react-router-dom";
import AuthNavbar from "../components/auth/AuthNavbar";
import { useSelector } from "react-redux";

export default function ProtectedLayout() {
  const { isLoggedIn } = useSelector((state) => state.auth);
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="relative z-10 flex flex-col min-h-screen">
      <AuthNavbar />
      <main className="flex-grow pt-24">
        <Outlet />
      </main>
    </div>
  );
}
