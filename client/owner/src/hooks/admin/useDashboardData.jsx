import { useEffect, useState, useCallback } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useDashboardData = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const response = await axiosInstance.get("/api/admin/dashboard");
      setData(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useRealtimeRefresh(
    [
      "booking:changed",
      "slot:changed",
      "review:changed",
      "turf:changed",
      "owner-request:changed",
      "owner:changed",
      "user:changed",
    ],
    fetchData
  );

  return { data, loading, error };
};

export default useDashboardData;
