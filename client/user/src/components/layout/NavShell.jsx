import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import Logo from "../common/Logo";
import ThemePicker from "../common/ThemePicker";
import ThemeSwitcher from "../common/ThemeSwitcher";

// All nav items share the same 36px control height and are centered in the
// fixed-height pill, so links, logo and actions line up on one horizontal axis.
const desktopLink = (isActive) =>
  `inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold leading-none transition-colors ${
    isActive
      ? "bg-tk-accent text-tk-on-accent"
      : "text-tk-muted hover:text-tk-text"
  }`;

const mobileLink = (isActive) =>
  isActive ? "bg-tk-accent text-tk-on-accent" : "text-tk-text";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const scrollToSection = (section) => {
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  if (section === "top") {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  document.getElementById(section)?.scrollIntoView({ behavior, block: "start" });
};

const pageMatches = (link, pathname) => {
  const to = link.to;
  if (link.end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
};

// On the home page the Home/Turfs links highlight whichever section is in
// view; everywhere else they simply navigate home.
const useActiveHomeSection = (homePath) => {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(
    location.hash === "#turfs" ? "turfs" : "top"
  );

  useEffect(() => {
    if (location.pathname !== homePath) return undefined;

    let frame = null;
    const update = () => {
      frame = null;
      const section = document.getElementById("turfs");
      if (!section) return;
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const marker = window.scrollY + window.innerHeight * 0.45;
      const next = marker >= sectionTop ? "turfs" : "top";
      setActiveSection((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (frame == null) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame != null) cancelAnimationFrame(frame);
    };
  }, [location.pathname, homePath]);

  return activeSection;
};

const NavItem = ({ link, homePath, activeSection, mobile = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const onHomePage = location.pathname === homePath;
  const isSectionLink = Boolean(link.section);

  const isActive = isSectionLink
    ? onHomePage && link.to === homePath && activeSection === link.section
    : pageMatches({ ...link, end: link.end || link.to === "/" }, location.pathname);

  const handleClick = (event) => {
    if (!isSectionLink) return;

    if (onHomePage && link.to === homePath) {
      event.preventDefault();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const hash = link.section === "turfs" ? "#turfs" : "";
      window.history.replaceState(null, "", `${link.to}${hash}`);
      scrollToSection(link.section);
      return;
    }

    event.preventDefault();
    const hash = link.section === "turfs" ? "#turfs" : "";
    navigate(`${link.to}${hash}`);
  };

  return (
    <Link
      to={link.to}
      onClick={handleClick}
      className={mobile ? mobileLink(isActive) : desktopLink(isActive)}
    >
      {link.label}
    </Link>
  );
};

// Floating pill navbar shared by the logged-out and logged-in menus.
// links: [{ to, label, end, section }]  action: the button on the right
// avatar: optional fixed top-right profile avatar
const NavShell = ({ homePath, links, action, avatar }) => {
  const activeSection = useActiveHomeSection(homePath);

  return (
    <header className="fixed inset-x-0 top-3 z-50 flex justify-center px-3 font-ui">
      <nav
        className={`tk-glass relative flex w-full max-w-4xl items-center justify-between gap-2 rounded-full px-3 py-2 lg:w-auto lg:max-w-none lg:justify-center lg:gap-3 ${
          avatar ? "pr-16 lg:pr-3" : ""
        }`}
      >
        <Link
          to={homePath}
          className="flex items-center pl-1"
          aria-label="TurfKaro home"
        >
          <Logo className="h-8 w-auto object-contain" />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={`${l.to}-${l.label}`} className="flex items-center">
              <NavItem
                link={l}
                homePath={homePath}
                activeSection={activeSection}
              />
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <ThemePicker />
          <ThemeSwitcher />
          {action}

          <div className="dropdown dropdown-end flex items-center lg:hidden">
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
                <li key={`${l.to}-${l.label}`}>
                  <NavItem
                    link={l}
                    homePath={homePath}
                    activeSection={activeSection}
                    mobile
                  />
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
};

export default NavShell;
