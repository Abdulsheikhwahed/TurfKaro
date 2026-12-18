import { useCallback, useEffect, useState } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useTurfPricing = () => {
  const [turfs, setTurfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTurfs = useCallback(async (options = {}) => {
    const silent = options?.silent === true;
    if (!silent) setLoading(true);
    try {
      const response = await axiosInstance.get("/api/owner/turf/all");
      setTurfs(Array.isArray(response.data) ? response.data : []);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err.response?.data?.message || "Could not load your turfs right now."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTurfs();
  }, [fetchTurfs]);

  useRealtimeRefresh("turf:changed", () => fetchTurfs({ silent: true }));

  const savePricing = useCallback(async (turfId, pricing) => {
    const response = await axiosInstance.put(
      `/api/owner/turf/${turfId}/pricing`,
      { pricing }
    );
    const data = response.data;
    setTurfs((prev) =>
      prev.map((turf) =>
        turf._id === turfId
          ? {
              ...turf,
              pricing: data.pricing,
              priceFrom: data.priceFrom,
              priceTo: data.priceTo,
            }
          : turf
      )
    );
    return data;
  }, []);

  return { turfs, loading, error, fetchTurfs, savePricing };
};

export default useTurfPricing;
