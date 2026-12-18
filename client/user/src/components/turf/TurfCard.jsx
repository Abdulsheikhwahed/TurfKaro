import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  MapPin,
  Star,
  Clock,
  ArrowRight,
  Navigation,
  Flame,
  Zap,
} from "lucide-react";
import { formatDistance } from "../../utils/geo";
import { formatInr } from "../../utils/pricing";

const TurfCard = ({ turf, distanceKm }) => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  const basePrice = Number(turf.pricePerHour) || 0;
  const priceFrom = Number(turf.priceFrom ?? basePrice);
  const priceTo = Number(turf.priceTo ?? basePrice);
  const hasRange = priceFrom !== priceTo;
  const peakEnabled = Boolean(turf.pricing?.peak?.enabled);
  const hourlyEnabled = Boolean(turf.pricing?.hourly?.enabled);

  // Opens Google Maps with a search for this turf (no API key needed)
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${turf.name}, ${turf.location}`
  )}`;

  const hasRating = turf.reviewCount > 0 && turf.avgRating > 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-tk-border bg-tk-surface font-ui transition-shadow duration-200 hover:shadow-xl">
      <div className="relative h-56 overflow-hidden bg-tk-surface-2 sm:h-60">
        {turf.image && (
          <img
            src={turf.image}
            alt={turf.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-tk-border bg-tk-surface px-2.5 py-1 font-mono text-xs font-semibold text-tk-text">
          <Star className="h-3.5 w-3.5 fill-tk-accent text-tk-accent" />
          {hasRating ? turf.avgRating.toFixed(1) : "New"}
        </span>
        <span
          className="absolute right-3 top-3 rounded-full bg-tk-accent px-3 py-1 font-mono text-sm font-semibold text-tk-on-accent"
          title={
            hasRange
              ? `${formatInr(priceFrom)} – ${formatInr(priceTo)} per hour`
              : `${formatInr(priceFrom)} per hour`
          }
        >
          {hasRange ? "From " : ""}
          {formatInr(priceFrom)}/hr
        </span>
        {(peakEnabled || hourlyEnabled) && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-tk-border bg-tk-surface px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-tk-accent">
            {peakEnabled ? (
              <>
                <Flame className="h-3 w-3" />
                Peak &amp; Off-Peak
              </>
            ) : (
              <>
                <Zap className="h-3 w-3" />
                Hourly rates
              </>
            )}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-display text-2xl leading-tight text-tk-text">
          {turf.name}
        </h3>

        <p className="flex items-start gap-2 text-sm text-tk-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="line-clamp-2">{turf.location}</span>
        </p>

        {distanceKm != null && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-tk-accent">
            <Navigation className="h-3.5 w-3.5" />
            {formatDistance(distanceKm)} away
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {turf.sportTypes.map((sport, index) => (
            <span
              key={index}
              className="rounded-full bg-tk-surface-2 px-3 py-1 text-xs font-medium text-tk-muted"
            >
              {sport}
            </span>
          ))}
        </div>

        <p className="mt-auto flex items-center gap-2 pt-1 text-sm text-tk-muted">
          <Clock className="h-4 w-4 shrink-0" />
          Open: {turf.openTime} – {turf.closeTime}
        </p>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-tk-border text-sm font-semibold text-tk-text transition-colors hover:border-tk-accent"
          >
            <MapPin className="h-4 w-4" />
            View on Map
          </a>
          <Link
            to={isLoggedIn ? `/auth/turf/${turf._id}` : `/turf/${turf._id}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-tk-accent text-sm font-semibold text-tk-on-accent transition hover:brightness-95"
          >
            View More
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default TurfCard;
