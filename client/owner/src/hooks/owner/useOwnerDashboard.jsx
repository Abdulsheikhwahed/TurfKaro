import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useOwnerDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    totalBookings: 0,
    totalReviews: 0,
    totalRevenue: 0,
    totalTurfs: 0,
    bookingsPerTurf: [],
    revenueOverTime: [],
    todaySchedule: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const firstLoad = useRef(true);

  const fetchDashboardData = useCallback(async () => {
    const initial = firstLoad.current;
    try {
      if (initial) setLoading(true);
      const response = await axiosInstance.get("/api/owner/dashboard");
      setDashboardData(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      if (initial) setError("Failed to fetch dashboard data");
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useRealtimeRefresh(
    [
      "booking:changed",
      "slot:changed",
      "review:changed",
      "turf:changed",
      "profile:changed",
    ],
    fetchDashboardData
  );

  return { dashboardData, loading, error, refresh: fetchDashboardData };
};

export default useOwnerDashboard;
