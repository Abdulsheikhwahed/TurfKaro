import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { LogOut, Menu, Plus } from "lucide-react";
import ThemePicker from "../common/ThemePicker.jsx";
import ThemeSwitcher from "../common/ThemeSwitcher.jsx";
import { logout } from "@redux/slices/authSlice.js";

const titles = [
  { match: "/owner/turfs", crumb: "Operations / My Turfs", title: "My Turfs" },
  { match: "/owner/add-turf", crumb: "Operations / Add Turf", title: "Add Turf" },
  { match: "/owner/bookings", crumb: "Operations / Bookings", title: "Bookings" },
  { match: "/owner/block-slots", crumb: "Operations / Block Time Slots", title: "Block Time Slots" },
  { match: "/owner/reviews", crumb: "Management / Reviews", title: "Reviews & Feedback" },
];

const getTitle = (pathname) => {
  const hit = titles.find((t) => pathname.startsWith(t.match));
  return hit || { crumb: "Overview / Command Center", title: "Command Center" };
};

const CommandHeader = ({ onMenu }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const role = useSelector((state) => state?.auth?.role);
  const displayName = useSelector(
    (state) => state?.auth?.user?.name || state?.auth?.name || ""
  );

  const { crumb, title } = getTitle(pathname);
  const roleLabel = role === "admin" ? "Administrator" : "Turf Owner";
  const initials =
    (displayName || roleLabel)
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "TK";

  const handleLogout = () => {
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-base-content/10 bg-base-300/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-base-content/10 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="flex min-w-0 flex-col">
          <span className="tk-mono truncate text-xs text-base-content/60">{crumb}</span>
          <h2 className="truncate text-base font-semibold leading-tight">{title}</h2>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="tk-mono hidden items-center gap-1 rounded border border-base-content/10 bg-primary/15 px-2 py-1 text-xs xl:inline-flex">
          <span className="h-2 w-2 rounded-full bg-primary" />
          System Online
        </span>

        <ThemePicker />
        <span className="hidden sm:block">
          <ThemeSwitcher />
        </span>

        <Link
          to="/owner/add-turf"
          className="inline-flex items-center gap-1 rounded bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-content hover:opacity-90"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">Add Turf</span>
        </Link>

        <div className="flex items-center gap-2 border-l border-base-content/10 pl-2">
          <div className="tk-head flex h-8 w-8 items-center justify-center rounded border border-base-content/10 bg-primary/15 text-sm font-semibold text-primary">
            {initials}
          </div>
          <div className="hidden flex-col xl:flex">
            <span className="text-xs font-medium leading-tight">
              {displayName || roleLabel}
            </span>
            <span className="tk-mono text-xs leading-tight text-base-content/60">
              {roleLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-base-content/10 text-base-content/70 hover:border-primary hover:text-primary"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
};

export { CommandHeader };
export default CommandHeader;
