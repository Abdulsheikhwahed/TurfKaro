import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronDown, ArrowRight, Crosshair } from "lucide-react";
import TurfCard from "./TurfCard";
import TurfCardSkeleton from "../ui/TurfCardSkeleton";
import useTurfData from "../../hooks/useTurfData";
import useGeolocation from "../../hooks/useGeolocation";
import { getTurfCoords, haversineKm } from "../../utils/geo";

const SORTS = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

// Search box + sport chips + sort + the grid of turf cards.
// limit: show only the first N results (used on the home page)
// viewAllTo: where the "View all turfs" button goes when there are more
const TurfExplorer = ({
  title,
  subtitle,
  limit,
  viewAllTo,
  as: Heading = "h2",
  preset = "featured",
  tabs,
  activeTab,
  onTabChange,
  showSort = true,
}) => {
  const { turfs, loading } = useTurfData();
  const [query, setQuery] = useState("");
  const [sport, setSport] = useState("all");
  const [sort, setSort] = useState("recommended");

  const isNearYou = preset === "near-you";
  const { position, status: geoStatus, locate } = useGeolocation({
    auto: isNearYou,
  });

  // Sports that exist in your data, e.g. ["Cricket", "Football"]
  const sports = useMemo(() => {
    const seen = new Map();
    (turfs || []).forEach((t) =>
      (t.sportTypes || []).forEach((s) => {
        const key = s.trim().toLowerCase();
        if (key && !seen.has(key)) seen.set(key, s.trim());
      })
    );
    return [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [turfs]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    let list = (turfs || []).filter((t) => {
      const matchesText =
        !term ||
        t.name.toLowerCase().includes(term) ||
        t.location.toLowerCase().includes(term) ||
        t.sportTypes.some((s) => s.toLowerCase().includes(term));
      const matchesSport =
        sport === "all" ||
        t.sportTypes.some((s) => s.trim().toLowerCase() === sport);
      return matchesText && matchesSport;
    });

    // "Near You": closest first, using the visitor's location.
    if (isNearYou) {
      if (!position) return list;
      return list
        .map((turf) => {
          const coords = getTurfCoords(turf);
          return {
            ...turf,
            distanceKm: coords ? haversineKm(position, coords) : null,
          };
        })
        .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }

    // "Top Rated": highest rating first, then most reviewed.
    if (preset === "top-rated") {
      return [...list].sort(
        (a, b) =>
          (b.avgRating || 0) - (a.avgRating || 0) ||
          (b.reviewCount || 0) - (a.reviewCount || 0)
      );
    }

    if (sort === "price-asc") list = [...list].sort((a, b) => a.pricePerHour - b.pricePerHour);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.pricePerHour - a.pricePerHour);
    if (sort === "rating") list = [...list].sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
    return list;
  }, [turfs, query, sport, sort, preset, isNearYou, position]);

  const shown = limit ? results.slice(0, limit) : results;
  const hasFilters = query.trim() !== "" || sport !== "all";

  return (
    <div className="font-ui text-tk-text">
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Heading className="font-display text-4xl leading-tight">{title}</Heading>
            {subtitle && <p className="mt-1 text-tk-muted">{subtitle}</p>}
          </div>
          {!loading && (
            <p className="font-mono text-sm text-tk-muted">
              Showing {shown.length} of {turfs.length} arenas
            </p>
          )}
        </div>

        {tabs && tabs.length > 0 && (
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Turf categories"
          >
            {tabs.map((tab) => {
              const active = (activeTab ?? preset) === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange?.(tab.id)}
                  className={`rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "border-tk-accent bg-tk-accent text-tk-on-accent"
                      : "border-tk-border bg-tk-surface text-tk-text hover:border-tk-accent"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Search, sport chips and sort */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-tk-border bg-tk-surface p-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block flex-1 lg:max-w-md">
          <span className="sr-only">Search turfs</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search turf, locality, or sport..."
            className="h-11 w-full rounded-full border border-tk-border bg-tk-bg pl-5 pr-14 text-sm text-tk-text placeholder:text-tk-muted focus:border-tk-accent focus:outline-none"
          />
          <span className="pointer-events-none absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-tk-accent text-tk-on-accent">
            <Search className="h-4 w-4" />
          </span>
        </label>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {[["all", "All Sports"], ...sports].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setSport(value)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                sport === value
                  ? "border-tk-accent bg-tk-accent text-tk-on-accent"
                  : "border-tk-border bg-tk-bg text-tk-text hover:border-tk-accent"
              }`}
            >
              {label}
            </button>
          ))}

          {showSort && (
            <>
              <span className="ml-2 shrink-0 text-sm text-tk-muted">Sort:</span>
              <div className="relative shrink-0">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-9 appearance-none rounded-full border border-tk-border bg-tk-bg pl-4 pr-9 text-sm text-tk-text focus:border-tk-accent focus:outline-none"
                  aria-label="Sort turfs"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tk-muted" />
              </div>
            </>
          )}
        </div>
      </div>

      {isNearYou && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-tk-border bg-tk-surface px-4 py-3 text-sm">
          {(geoStatus === "idle" || geoStatus === "loading") && (
            <span className="flex items-center gap-2 text-tk-muted">
              <Crosshair className="h-4 w-4 animate-pulse text-tk-accent" />
              Finding your location…
            </span>
          )}
          {geoStatus === "done" && position && (
            <span className="flex items-center gap-2 text-tk-muted">
              <Crosshair className="h-4 w-4 text-tk-accent" />
              Sorted by distance from your location.
            </span>
          )}
          {geoStatus === "denied" && (
            <>
              <span className="text-tk-muted">
                Location is off, so we can’t sort by distance. Turn it on to see
                the closest turfs first.
              </span>
              <button
                type="button"
                onClick={locate}
                className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-bg px-3 py-1.5 font-semibold hover:border-tk-accent"
              >
                <Crosshair className="h-4 w-4" /> Try again
              </button>
            </>
          )}
          {geoStatus === "unsupported" && (
            <span className="text-tk-muted">
              This browser can’t share your location.
            </span>
          )}
        </div>
      )}

      {!loading && shown.length === 0 && (
        <p className="py-12 text-center text-tk-muted">
          {hasFilters ? "No turfs match your search." : "No turfs available yet."}
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <TurfCardSkeleton key={i} />)
          : shown.map((turf) => (
              <TurfCard
                key={turf._id}
                turf={turf}
                distanceKm={turf.distanceKm}
              />
            ))}
      </div>

      {!loading && viewAllTo && results.length > shown.length && (
        <div className="mt-8 text-center">
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-2 rounded-full bg-tk-accent px-6 py-3 text-sm font-semibold text-tk-on-accent hover:brightness-95"
          >
            View all turfs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default TurfExplorer;
