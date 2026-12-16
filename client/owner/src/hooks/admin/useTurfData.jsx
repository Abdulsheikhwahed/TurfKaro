import { useEffect, useState, useCallback } from "react";
import axiosInstance from "../useAxiosInstance";
import { useParams } from "react-router-dom";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useTurfData = () => {
  const [turfData, setTurfData] = useState(null);
  const [loading, setLoading] = useState(true);

  const { ownerId } = useParams();

  const fetchTurfData = useCallback(
    async (options = {}) => {
      const silent = options?.silent === true;
      if (!silent) setLoading(true);
      try {
        const response = await axiosInstance.get(
          `/api/admin/owners/${ownerId}/turf`
        );
        const result = await response.data;
        setTurfData(result.turfs);
      } catch (err) {
        console.log(err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [ownerId]
  );

  useEffect(() => {
    fetchTurfData();
  }, [fetchTurfData]);

  useRealtimeRefresh(["turf:changed", "review:changed"], (payload) => {
    if (
      payload?.ownerId &&
      ownerId &&
      String(payload.ownerId) !== String(ownerId)
    ) {
      return;
    }
    fetchTurfData({ silent: true });
  });

  return { turfData, loading };
};

export default useTurfData;
