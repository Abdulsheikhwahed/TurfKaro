import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useOwnerBookings = () => {
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterDays, setFilterDays] = useState(0);
  const [sortConfig, setSortConfig] = useState(null);
  const firstLoad = useRef(true);

  const fetchBookings = useCallback(async () => {
    const initial = firstLoad.current;
    try {
      if (initial) setLoading(true);
      const response = await axiosInstance.get("/api/owner/bookings");
      setAllBookings(response.data);
      setError(null);
    } catch (err) {
      if (err.response?.status === 404) {
        setAllBookings([]);
      } else if (initial) {
        setError(
          err.response?.data?.message || "Failed to fetch bookings"
        );
      }
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  // Immediately reflect a scanned pass in the table, then refresh in the
  // background so derived fields stay in sync with the server.
  const applyBookingUpdate = useCallback((updatedBooking) => {
    if (!updatedBooking?.id) return;
    setAllBookings((previous) =>
      previous.map((booking) =>
        String(booking.id) === String(updatedBooking.id)
          ? { ...booking, ...updatedBooking }
          : booking
      )
    );
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useRealtimeRefresh(["booking:changed", "profile:changed"], fetchBookings);

  const filteredBookings = useMemo(() => {
    if (!filterDays) return allBookings;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - filterDays);
    return allBookings.filter(
      (booking) => new Date(booking.bookingDate) >= cutoffDate
    );
  }, [allBookings, filterDays]);

  const sortedBookings = useMemo(() => {
    let sortableBookings = [...filteredBookings];
    if (sortConfig !== null) {
      sortableBookings.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === "ascending" ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === "ascending" ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableBookings;
  }, [filteredBookings, sortConfig]);

  const requestSort = (key) => {
    let direction = "ascending";
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === "ascending"
    ) {
      direction = "descending";
    }
    setSortConfig({ key, direction });
  };

  return {
    bookings: sortedBookings,
    loading,
    error,
    filterDays,
    setFilterDays,
    sortConfig,
    requestSort,
    applyBookingUpdate,
    refreshBookings: fetchBookings,
  };
};

export default useOwnerBookings;
