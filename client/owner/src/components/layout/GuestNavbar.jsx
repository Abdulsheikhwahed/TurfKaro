import { Link } from "react-router-dom";
import ThemeSwitcher from "../common/ThemeSwitcher";
import ThemePicker from "../common/ThemePicker";
import Logo from "../common/Logo";

// Minimal guest chrome: brand, theme controls and a login shortcut.
// The marketing/home page has been removed, so there is no "Home" link.
const GuestNavbar = () => {
  return (
    <div className="navbar bg-base-100 fixed top-0 z-50 shadow-md animate-slide-in-top">
      <div className="navbar-start">
        <Link to="/login" className="btn btn-ghost normal-case text-xl">
          <Logo />
        </Link>
      </div>

      <div className="navbar-end">
        <ThemePicker />
        <ThemeSwitcher />
        <Link to="/login" className="btn btn-primary">
          Login
        </Link>
      </div>
    </div>
  );
};

export default GuestNavbar;
