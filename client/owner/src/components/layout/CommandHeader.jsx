import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { LogOut, Menu, Plus, UserPlus } from "lucide-react";
import ThemePicker from "../common/ThemePicker.jsx";
import ThemeSwitcher from "../common/ThemeSwitcher.jsx";
import Avatar from "../common/Avatar.jsx";
import { logout } from "@redux/slices/authSlice.js";

const titles = [
  { match: "/admin/profile", crumb: "Account / Profile", title: "Profile Settings" },
  { match: "/admin/owner-requests/new", crumb: "Operations / Owner Requests", title: "New Owner Requests" },
  { match: "/admin/owner-requests/rejected", crumb: "Operations / Owner Requests", title: "Rejected Requests" },
  { match: "/admin/owners", crumb: "Business / Owners", title: "Owners" },
  { match: "/admin/users", crumb: "Business / Users", title: "Users" },
  { match: "/admin/turfs", crumb: "Operations / Turfs", title: "All Turfs" },
  { match: "/admin/transactions", crumb: "Business / Revenue", title: "Revenue & Payments" },
  { match: "/admin", crumb: "Overview / Command Center", title: "Command Center" },

  { match: "/owner/profile", crumb: "Account / Profile", title: "Profile Settings" },
  { match: "/owner/turfs", crumb: "Operations / My Turfs", title: "My Turfs" },
  { match: "/owner/add-turf", crumb: "Operations / Add Turf", title: "Add Turf" },
  { match: "/owner/pricing", crumb: "Operations / Pricing & Rates", title: "Pricing & Rates" },
  { match: "/owner/bookings", crumb: "Operations / Bookings", title: "Bookings" },
  { match: "/owner/block-slots", crumb: "Operations / Block Time Slots", title: "Block Time Slots" },
  { match: "/owner/reviews", crumb: "Management / Reviews & Feedback", title: "Reviews & Feedback" },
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
  const user = useSelector((state) => state?.auth?.user);
  const displayName = user?.name || "";

  const isAdmin = role === "admin";
  const { crumb, title } = getTitle(pathname);
  const roleLabel = isAdmin ? "Administrator" : "Turf Owner";
  const profileHref = isAdmin ? "/admin/profile" : "/owner/profile";

  const handleLogout = () => {
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-base-content/10 bg-base-100/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-base-content/10 text-base-content/80 hover:bg-base-300 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="flex min-w-0 flex-col">
          <span className="tk-mono truncate text-[11px] uppercase tracking-[0.12em] text-base-content/50">
            {crumb}
          </span>
          <h2 className="truncate text-base font-semibold leading-tight">{title}</h2>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span className="tk-mono hidden items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary xl:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          System Online
        </span>

        <ThemePicker />
        <ThemeSwitcher />

        <Link
          to={isAdmin ? "/admin/owner-requests/new" : "/owner/add-turf"}
          className="inline-flex items-center gap-1 rounded bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-content transition hover:brightness-95"
        >
          {isAdmin ? <UserPlus size={16} /> : <Plus size={16} />}
          <span className="hidden sm:inline">{isAdmin ? "Requests" : "Add Turf"}</span>
        </Link>

        <div className="flex items-center gap-2 border-l border-base-content/10 pl-2">
          <Link
            to={profileHref}
            title="Profile settings"
            aria-label="Profile settings"
            className="flex items-center gap-2 rounded px-1 py-1 transition hover:bg-base-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar
              src={user?.avatar}
              name={displayName || roleLabel}
              className="h-8 w-8"
              shapeClass="rounded"
              textClassName="text-sm"
            />
            <div className="hidden flex-col xl:flex">
              <span className="text-xs font-medium leading-tight">
                {displayName || roleLabel}
              </span>
              <span className="tk-mono text-[11px] leading-tight text-base-content/55">
                {roleLabel}
              </span>
            </div>
          </Link>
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
