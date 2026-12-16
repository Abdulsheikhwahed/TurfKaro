import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { LogOut } from "lucide-react";
import NavShell from "../layout/NavShell";
import ProfileMenu from "../profile/ProfileMenu";
import { logout } from "../../redux/slices/authSlice.js";

const links = [
  { to: "/auth", label: "Home", end: true, section: "top" },
  { to: "/auth", label: "Turfs", section: "turfs" },
  { to: "/auth/booking-history", label: "My Bookings" },
  { to: "/auth/become-owner", label: "Become an Owner" },
  { to: "/auth/profile", label: "Profile" },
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
      avatar={<ProfileMenu />}
      action={
        <button
          onClick={handleLogout}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-tk-border px-3 text-sm font-semibold leading-none text-tk-text hover:border-tk-accent"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      }
    />
  );
}
