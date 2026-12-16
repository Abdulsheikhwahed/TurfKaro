import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

// Keeps the sidebar "Reviews & Feedback" badge in sync with reviews that still
// need an owner reply. Only owner sockets fetch it; admin side gets 0.
const usePendingReviewCount = () => {
  const role = useSelector((state) => state?.auth?.role);
  const enabled = role === "owner";
  const [pendingCount, setPendingCount] = useState(0);

  const fetchPendingCount = useCallback(async () => {
    if (!enabled) return;
    try {
      const { data } = await axiosInstance.get(
        "/api/owner/reviews/pending-count"
      );
      setPendingCount(Number(data?.pendingCount) || 0);
    } catch {
      // The badge is best-effort; keep the last known value on errors.
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setPendingCount(0);
      return;
    }
    fetchPendingCount();
  }, [enabled, fetchPendingCount]);

  useRealtimeRefresh(["review:changed"], fetchPendingCount, enabled);

  return pendingCount;
};

export default usePendingReviewCount;
