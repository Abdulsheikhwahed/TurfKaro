import { Link } from "react-router-dom";
import NavShell from "./NavShell";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/turfs", label: "Turfs" },
];

const Navbar = () => (
  <NavShell
    homePath="/"
    links={links}
    action={
      <Link
        to="/login"
        className="rounded-full bg-tk-accent px-4 py-2 text-sm font-semibold text-tk-on-accent hover:brightness-95"
      >
        Login
      </Link>
    }
  />
);

export default Navbar;
