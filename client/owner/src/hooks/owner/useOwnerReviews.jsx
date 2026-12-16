import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useOwnerReviews = () => {
  const [turfs, setTurfs] = useState([]);
  const [selectedTurf, setSelectedTurf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const firstLoad = useRef(true);

  const fetchTurfs = useCallback(async () => {
    const initial = firstLoad.current;
    try {
      if (initial) setLoading(true);
      const response = await axiosInstance.get(
        "/api/owner/reviews/turfs-with-reviews"
      );
      setTurfs(response.data);
      setError(null);
    } catch (err) {
      if (initial) setError("Failed to fetch turfs and reviews");
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTurfs();
  }, [fetchTurfs]);

  useRealtimeRefresh(["review:changed", "turf:changed"], fetchTurfs);

  return { turfs, selectedTurf, setSelectedTurf, loading, error };
};

export default useOwnerReviews;
