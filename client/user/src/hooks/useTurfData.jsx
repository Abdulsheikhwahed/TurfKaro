import { useSelector, useDispatch } from "react-redux";
import { setTurfs, setLoading, setError } from "../redux/slices/turfSlice";
import axiosInstance from "../hooks/useAxiosInstance";
import { useEffect, useCallback } from "react";
import useRealtimeRefresh from "../realtime/useRealtimeRefresh";

const useTurfData = () => {
  const dispatch = useDispatch();
  const { turfs, loading } = useSelector((state) => state.turf);

  const fetchTurfData = useCallback(
    async (options = {}) => {
      const silent = options?.silent === true;
      try {
        if (!silent) dispatch(setLoading(true));
        const response = await axiosInstance.get("/api/user/turf/all");
        const data = await response.data.turfs;
        dispatch(setTurfs(data));
      } catch (err) {
        if (!silent) dispatch(setError(err.message));
      } finally {
        if (!silent) dispatch(setLoading(false));
      }
    },
    [dispatch]
  );

  useEffect(() => {
    fetchTurfData();
  }, [fetchTurfData]);

  // New/edited/deleted turfs and new ratings arrive without a refresh.
  useRealtimeRefresh(["turf:changed", "review:changed"], () =>
    fetchTurfData({ silent: true })
  );

  return { turfs, loading };
};

export default useTurfData;
