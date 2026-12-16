import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useOwnerReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [turfs, setTurfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const firstLoad = useRef(true);

  const fetchReviews = useCallback(async () => {
    const initial = firstLoad.current;
    try {
      if (initial) setLoading(true);
      const response = await axiosInstance.get("/api/owner/reviews");
      const data = response.data || {};
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setTurfs(Array.isArray(data.turfs) ? data.turfs : []);
      setError(null);
    } catch (err) {
      if (initial) {
        setError(err.response?.data?.message || "Failed to fetch reviews");
      }
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useRealtimeRefresh(["review:changed", "turf:changed"], fetchReviews);

  const applyReviewUpdate = useCallback((updatedReview) => {
    if (!updatedReview?.id) return;
    setReviews((previous) =>
      previous.map((review) =>
        String(review.id) === String(updatedReview.id)
          ? { ...review, ...updatedReview }
          : review
      )
    );
  }, []);

  const replyToReview = useCallback(
    async (reviewId, reply) => {
      const { data } = await axiosInstance.post(
        `/api/owner/reviews/${reviewId}/reply`,
        { reply }
      );
      if (data?.review) applyReviewUpdate(data.review);
      return data?.review || null;
    },
    [applyReviewUpdate]
  );

  const toggleFlag = useCallback(
    async (review) => {
      const { data } = await axiosInstance.post(
        `/api/owner/reviews/${review.id}/flag`,
        { flagged: !review.flagged }
      );
      if (data?.review) applyReviewUpdate(data.review);
      return data?.review || null;
    },
    [applyReviewUpdate]
  );

  return {
    reviews,
    turfs,
    loading,
    error,
    refresh: fetchReviews,
    replyToReview,
    toggleFlag,
  };
};

export default useOwnerReviews;
