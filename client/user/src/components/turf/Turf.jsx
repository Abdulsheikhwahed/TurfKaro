import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import TurfCard from "./TurfCard.jsx";
import TurfCardSkeleton from "../ui/TurfCardSkeleton.jsx";
import useTurfData from "../../hooks/useTurfData.jsx";
import SearchTurf from "../search/SearchTurf.jsx";

const Turf = () => {
  const { turfs, loading, error } = useTurfData();
  const [searchTerm, setSearchTerm] = useState("");
  const [sport, setSport] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [open, setOpen] = useState(false);

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  // Unique sports from the turfs that exist, e.g. ["cricket", "football"]
  const sportOptions = useMemo(() => {
    const all = (turfs || []).flatMap((t) =>
      (t.sportTypes || []).map((s) => s.trim().toLowerCase())
    );
    return [...new Set(all)].filter(Boolean).sort();
  }, [turfs]);

  const filteredTurfs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const limit = Number(maxPrice);

    let list = (turfs || []).filter((turf) => {
      const matchesSearch =
        !term ||
        turf.name.toLowerCase().includes(term) ||
        turf.sportTypes.some((s) => s.toLowerCase().includes(term)) ||
        turf.location.toLowerCase().includes(term);

      const matchesSport =
        sport === "all" ||
        turf.sportTypes.some((s) => s.trim().toLowerCase() === sport);

      const matchesPrice = !maxPrice || turf.pricePerHour <= limit;

      return matchesSearch && matchesSport && matchesPrice;
    });

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.pricePerHour - b.pricePerHour);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.pricePerHour - a.pricePerHour);
    } else if (sortBy === "name") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [turfs, searchTerm, sport, maxPrice, sortBy]);

  // How many of the popup's filters are active (shown as a badge on the button)
  const activeCount =
    (sport !== "all" ? 1 : 0) +
    (maxPrice !== "" ? 1 : 0) +
    (sortBy !== "default" ? 1 : 0);

  const hasFilters = searchTerm.trim() !== "" || activeCount > 0;

  const resetFilters = () => {
    setSearchTerm("");
    setSport("all");
    setMaxPrice("");
    setSortBy("default");
  };

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 ">
      <h1 className="text-3xl font-bold text-center mb-8">Discover Turfs</h1>
      <SearchTurf onSearch={handleSearch} />

      {/* Filter button + popup */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm opacity-70">
          {!loading &&
            `${filteredTurfs.length} turf${
              filteredTurfs.length === 1 ? "" : "s"
            } found`}
        </p>

        <div className="relative">
          <button
            className="btn btn-outline btn-sm gap-2"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Filter and sort"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filter &amp; Sort</span>
            {activeCount > 0 && (
              <span className="badge badge-primary badge-sm">{activeCount}</span>
            )}
          </button>

          {open && (
            <>
              {/* click outside to close */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 z-20 w-72 rounded-box bg-base-100 p-4 shadow-xl border border-base-300">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Filter &amp; Sort</h3>
                  <button
                    className="btn btn-ghost btn-xs btn-circle"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <label className="form-control w-full mb-3">
                  <span className="label-text mb-1">Sport</span>
                  <select
                    className="select select-bordered select-sm capitalize"
                    value={sport}
                    onChange={(e) => setSport(e.target.value)}
                  >
                    <option value="all">All sports</option>
                    {sportOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-control w-full mb-3">
                  <span className="label-text mb-1">
                    Max price per hour (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Any"
                    className="input input-bordered input-sm"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </label>

                <label className="form-control w-full mb-4">
                  <span className="label-text mb-1">Sort by</span>
                  <select
                    className="select select-bordered select-sm"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="default">Default</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                    <option value="name">Name (A to Z)</option>
                  </select>
                </label>

                <div className="flex justify-between">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={resetFilters}
                    disabled={!hasFilters}
                  >
                    Reset
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setOpen(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {!loading && filteredTurfs.length === 0 && (
        <p className="text-center opacity-70 mt-8">
          {hasFilters
            ? "No turfs match your filters."
            : "No turfs available yet."}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <TurfCardSkeleton key={`skeleton-${index}`} />
            ))
          : filteredTurfs.map((turf) => (
              <TurfCard key={turf._id} turf={turf} />
            ))}
      </div>
    </div>
  );
};

export default Turf;
