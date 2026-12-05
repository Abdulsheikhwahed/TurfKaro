import { Link, NavLink } from "react-router-dom";
import { Menu } from "lucide-react";
import Logo from "../common/Logo";
import ThemePicker from "../common/ThemePicker";
import ThemeSwitcher from "../common/ThemeSwitcher";

const desktopLink = ({ isActive }) =>
  `rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
    isActive
      ? "bg-tk-accent text-tk-on-accent"
      : "text-tk-muted hover:text-tk-text"
  }`;

const mobileLink = ({ isActive }) =>
  isActive ? "bg-tk-accent text-tk-on-accent" : "text-tk-text";

// Floating pill navbar shared by the logged-out and logged-in menus.
// links: [{ to, label, end }]    action: the button on the right (Login / Logout)
const NavShell = ({ homePath, links, action }) => (
  <header className="fixed inset-x-0 top-3 z-50 flex justify-center px-3 font-ui">
    <nav className="flex w-full max-w-4xl items-center justify-between gap-2 rounded-full border border-tk-border bg-[var(--tk-glass)] px-3 py-2 shadow-lg backdrop-blur-md lg:w-auto lg:max-w-none lg:justify-center lg:gap-4">
      <Link to={homePath} className="flex items-center pl-1" aria-label="TurfKaro home">
        <Logo className="h-8 w-auto object-contain" />
      </Link>

      <ul className="hidden items-center gap-1 lg:flex">
        {links.map((l) => (
          <li key={l.to}>
            <NavLink to={l.to} end={l.end} className={desktopLink}>
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-1">
        <ThemePicker />
        <ThemeSwitcher />
        {action}

        <div className="dropdown dropdown-end lg:hidden">
          <label tabIndex={0} className="btn btn-ghost btn-circle" aria-label="Menu">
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
  </header>
);

export default NavShell;
