import { Link, NavLink } from "react-router-dom";
import { Menu } from "lucide-react";
import Logo from "../common/Logo";
import ThemePicker from "../common/ThemePicker";
import ThemeSwitcher from "../common/ThemeSwitcher";

// All nav items share the same 36px control height and are centered in the
// fixed-height pill, so links, logo and actions line up on one horizontal axis.
const desktopLink = ({ isActive }) =>
  `inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold leading-none transition-colors ${
    isActive
      ? "bg-tk-accent text-tk-on-accent"
      : "text-tk-muted hover:text-tk-text"
  }`;

const mobileLink = ({ isActive }) =>
  isActive ? "bg-tk-accent text-tk-on-accent" : "text-tk-text";

// Floating pill navbar shared by the logged-out and logged-in menus.
// links: [{ to, label, end }]    action: the button on the right (Login / Logout)
// avatar: optional fixed top-right profile avatar
const NavShell = ({ homePath, links, action, avatar }) => (
  <header className="fixed inset-x-0 top-3 z-50 flex justify-center px-3 font-ui">
    <nav
      className={`tk-glass relative flex h-12 w-full max-w-4xl items-center justify-between gap-2 rounded-full px-3 lg:w-auto lg:max-w-none lg:justify-center lg:gap-3 ${
        avatar ? "pr-16 lg:pr-3" : ""
      }`}
    >
      <Link
        to={homePath}
        className="flex h-full items-center pl-1"
        aria-label="TurfKaro home"
      >
        <Logo className="h-8 w-auto object-contain" />
      </Link>

      <ul className="hidden h-full items-center gap-1 lg:flex">
        {links.map((l) => (
          <li key={l.to} className="flex h-full items-center">
            <NavLink to={l.to} end={l.end} className={desktopLink}>
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="flex h-full items-center gap-1">
        <ThemePicker />
        <ThemeSwitcher />
        {action}

        <div className="dropdown dropdown-end flex h-full items-center lg:hidden">
          <label
            tabIndex={0}
            className="btn btn-ghost btn-circle h-9 min-h-0 w-9 p-0"
            aria-label="Menu"
          >
            <Menu size={22} />
          </label>
          <ul
            tabIndex={0}
            className="menu dropdown-content z-[60] mt-3 w-56 rounded-2xl border border-tk-border bg-tk-surface p-2 shadow-xl"
          >
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className={mobileLink}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>

    {avatar && (
      <div className="absolute right-3 top-0 z-[60] flex h-full items-center">
        {avatar}
      </div>
    )}
  </header>
);

export default NavShell;
