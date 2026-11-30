import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { LogOut } from "lucide-react";
import NavShell from "../layout/NavShell";
import { logout } from "../../redux/slices/authSlice.js";

const links = [
  { to: "/auth", label: "Home", end: true },
  { to: "/auth/turfs", label: "Turfs" },
  { to: "/auth/booking-history", label: "My Bookings" },
  { to: "/auth/become-owner", label: "Become an Owner" },
];

export default function AuthNavbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <NavShell
      homePath="/auth"
      links={links}
      action={
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-full border border-tk-border px-3 py-2 text-sm font-semibold text-tk-text hover:border-tk-accent"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      }
    />
  );
}
