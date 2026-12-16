import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { UserRound } from "lucide-react";
import Avatar from "../common/Avatar";

// Fixed navbar avatar. Only the avatar is visible at rest; the player's name
// slides out to the left on hover or keyboard focus.
const ProfileMenu = () => {
  const user = useSelector((state) => state.auth.user);
  const name = user?.name || "Player";

  return (
    <Link
      to="/auth/profile"
      aria-label={user?.name ? `${user.name} — profile settings` : "Profile settings"}
      className="group relative inline-flex items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-tk-accent"
    >
      <span className="pointer-events-none absolute right-full top-1/2 mr-2 flex -translate-y-1/2 translate-x-2 items-center whitespace-nowrap rounded-full border border-tk-border bg-tk-surface px-3 py-1.5 text-sm font-semibold text-tk-text opacity-0 shadow-lg transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        {name}
      </span>

      {user ? (
        <Avatar
          src={user.avatar}
          name={name}
          className="h-14 w-14 border-2 border-tk-accent"
          textClassName="text-sm"
        />
      ) : (
        <span className="bg-tk-accent-15 inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-tk-accent text-tk-accent">
          <UserRound size={22} />
        </span>
      )}
    </Link>
  );
};

export default ProfileMenu;
