import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import TurfExplorer from "./TurfExplorer";

const Turf = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <Link
        to={isLoggedIn ? "/auth" : "/"}
        className="mb-6 inline-flex items-center gap-2 font-ui text-sm font-semibold text-tk-muted hover:text-tk-text"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
      <TurfExplorer
        as="h1"
        title="All Turfs"
        subtitle="Browse every arena, compare hourly rates, and pick your slot."
      />
    </div>
  );
};

export default Turf;
