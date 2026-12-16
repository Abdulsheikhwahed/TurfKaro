// useOwners.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const matchesTerm = (owner, term) =>
  owner.name?.toLowerCase().includes(term) ||
  owner.email?.toLowerCase().includes(term);

const useOwners = () => {
  const [owners, setOwners] = useState({
    all: [],
    filtered: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const searchTermRef = useRef("");

  const handleSearch = (value) => {
    setSearchTerm(value);
    searchTermRef.current = value;
    const needle = value.trim().toLowerCase();
    setOwners((prev) => ({
      ...prev,
      filtered: needle ? prev.all.filter((owner) => matchesTerm(owner, needle)) : prev.all,
    }));
  };

  const fetchOwners = useCallback(async () => {
    try {
      const response = await axiosInstance.get("/api/admin/owners/list");
      const result = response.data.owners || [];
      const needle = searchTermRef.current.trim().toLowerCase();
      setOwners({
        all: result,
        filtered: needle ? result.filter((owner) => matchesTerm(owner, needle)) : result,
      });
    } catch (err) {
      console.error("Error fetching owners:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOwners();
  }, [fetchOwners]);

  useRealtimeRefresh("owner:changed", fetchOwners);

  return { owners: owners.filtered, loading, searchTerm, handleSearch };
};

export default useOwners;
