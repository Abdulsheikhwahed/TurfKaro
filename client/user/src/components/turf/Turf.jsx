import { useState } from "react";
import TurfCard from "./TurfCard.jsx";
import TurfCardSkeleton from "../ui/TurfCardSkeleton.jsx";
import useTurfData from "../../hooks/useTurfData.jsx";
import SearchTurf from "../search/SearchTurf.jsx";

const Turf = () => {
  const { turfs, loading, error } = useTurfData();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  const term = searchTerm.trim().toLowerCase();
  const filteredTurfs = term
    ? turfs.filter(
        (turf) =>
          turf.name.toLowerCase().includes(term) ||
          turf.sportTypes.some((sport) => sport.toLowerCase().includes(term)) ||
          turf.location.toLowerCase().includes(term)
      )
    : turfs;

  return (
    <div className="container mx-auto px-4 py-8 ">
      <h1 className="text-3xl font-bold text-center mb-8">Discover Turfs</h1>
      <SearchTurf onSearch={handleSearch} />

      {!loading && filteredTurfs.length === 0 && (
        <p className="text-center opacity-70 mt-8">
          {term ? "No turfs match your search." : "No turfs available yet."}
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
