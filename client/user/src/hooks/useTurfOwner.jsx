import { useEffect, useState } from "react";
import axiosInstance from "./useAxiosInstance";
import useRealtimeRefresh from "../realtime/useRealtimeRefresh";

// Fetches the turf owner's contact card (name, phone, email) for logged-in
// players. Guests never call the protected endpoint.
const useTurfOwner = (turfId, enabled = true) => {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!turfId || !enabled) {
      setOwner(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const { data } = await axiosInstance.get(
          `/api/user/turf/owner/${turfId}`
        );
        if (!cancelled) setOwner(data?.owner || null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message || "Could not load owner details"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [turfId, enabled, refreshTick]);

  // Owner changed name/phone/avatar -> refresh the contact card.
  useRealtimeRefresh(
    "owner:changed",
    () => setRefreshTick((tick) => tick + 1),
    Boolean(turfId && enabled)
  );

  return { owner, loading, error };
};

export default useTurfOwner;
