import { useEffect, useState, useCallback } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useTurfData = () => {
  const [turfData, setTurfData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchTurfData = useCallback(async () => {
    try {
      const response = await axiosInstance.get(`/api/admin/turfs/all`);
      const result = await response.data;
      setTurfData(result.turfs);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTurfData();
  }, [fetchTurfData]);

  useRealtimeRefresh(["turf:changed", "review:changed"], fetchTurfData);

  return { turfData, loading };
};

export default useTurfData;
