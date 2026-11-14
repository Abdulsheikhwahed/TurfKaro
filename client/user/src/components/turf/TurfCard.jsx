import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

const TurfCard = ({ turf }) => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  // Opens Google Maps with a search for this turf (no API key needed)
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${turf.name}, ${turf.location}`
  )}`;

  return (
    <div className="card bg-base-100 shadow-xl animate-bounce-fade-in">
      <figure>
        <img
          src={turf.image}
          alt={turf.name}
          className="w-full h-48 object-cover"
        />
      </figure>
      <div className="card-body">
        <h1 className="card-title">{turf.name}</h1>
        <div className="flex items-start gap-2 text-sm opacity-80">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
          <span className="line-clamp-2">{turf.location}</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          {turf.sportTypes.map((sport, index) => (
            <span key={index} className="badge badge-outline">
              {sport}
            </span>
          ))}
        </div>
        <p className="mt-2">
          Open: {turf.openTime} - {turf.closeTime}
        </p>
        <div className="card-actions justify-end mt-4">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-primary btn-sm"
          >
            <MapPin className="w-4 h-4" />
            Map
          </a>
          <Link
            to={isLoggedIn ? `/auth/turf/${turf._id}` : `/turf/${turf._id}`}
            className="btn btn-outline btn-primary btn-sm"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TurfCard;
