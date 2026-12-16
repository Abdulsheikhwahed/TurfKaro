import { useEffect, useState, useCallback } from "react";
import axiosInstance from "./useAxiosInstance";
import toast from "react-hot-toast";
import useRealtimeRefresh from "../realtime/useRealtimeRefresh";

const useReviews = (turfId) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);

  const fetchReviews = useCallback(
    async (options = {}) => {
      const silent = options?.silent === true;
      try {
        const response = await axiosInstance.get(`/api/user/review/${turfId}`);
        const result = response.data;
        setReviews(result.reviews);
        setAverageRating(result.averageRating);
      } catch (err) {
        console.log(err, "error");
        if (!silent) toast.error(err.response?.data?.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [turfId]
  );

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useRealtimeRefresh("review:changed", (payload) => {
    if (payload?.turfId && String(payload.turfId) !== String(turfId)) return;
    fetchReviews({ silent: true });
  });

  return { reviews, loading, averageRating };
};

export default useReviews;
