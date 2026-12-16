import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { LogOut } from "lucide-react";
import NavShell from "./NavShell";
import ProfileMenu from "../profile/ProfileMenu";
import { logout } from "../../redux/slices/authSlice";

const publicLinks = [
  { to: "/", label: "Home", end: true, section: "top" },
  { to: "/", label: "Turfs", section: "turfs" },
];

const loggedInLinks = [
  ...publicLinks,
  { to: "/auth/booking-history", label: "My Bookings" },
  { to: "/auth/become-owner", label: "Become an Owner" },
];

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  if (!isLoggedIn) {
    return (
      <NavShell
        homePath="/"
        links={publicLinks}
        action={
          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-full bg-tk-accent px-4 text-sm font-semibold leading-none text-tk-on-accent hover:brightness-95"
          >
            Login
          </Link>
        }
      />
    );
  }

  const handleLogout = () => {
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <NavShell
      homePath="/"
      links={loggedInLinks}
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
};

export default Navbar;
