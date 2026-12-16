import { useEffect, useState, useCallback } from "react";
import axiosInstance from "./useAxiosInstance";
import toast from "react-hot-toast";
import { format, parseISO, subHours, subMinutes, isValid } from "date-fns";
import useRealtimeRefresh from "../realtime/useRealtimeRefresh";

export default function useBookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const formatBookingsData = (bookings) => {
    if (!Array.isArray(bookings)) return [];

    return bookings.map((booking) => {
      // Handle missing booking data safely
      if (!booking) return null;

      const timeSlot = booking.timeSlot;

      // Handle missing or null timeSlot
      if (!timeSlot || !timeSlot.startTime || !timeSlot.endTime) {
        return {
          ...booking,
          timeSlot: {
            ...(timeSlot || {}),
            formattedStartTime: "N/A",
            formattedEndTime: "N/A",
            date: "N/A",
          },
        };
      }

      const adjustTime = (timeString) => {
        const date = parseISO(timeString);

        if (!isValid(date)) return null;

        return subMinutes(subHours(date, 5), 30);
      };

      const adjustedStartTime = adjustTime(timeSlot.startTime);
      const adjustedEndTime = adjustTime(timeSlot.endTime);

      return {
        ...booking,
        timeSlot: {
          ...timeSlot,
          formattedStartTime: adjustedStartTime
            ? format(adjustedStartTime, "hh:mm a")
            : "N/A",
          formattedEndTime: adjustedEndTime
            ? format(adjustedEndTime, "hh:mm a")
            : "N/A",
          date: adjustedStartTime
            ? format(adjustedStartTime, "dd MMM yyyy")
            : "N/A",
        },
      };
    }).filter(Boolean);
  };

  const fetchBookings = useCallback(async (options = {}) => {
    const silent = options?.silent === true;
    if (!silent) setLoading(true);

    try {
      const response = await axiosInstance.get(
        "/api/user/booking/get-bookings"
      );

      const result = response.data;
      const formattedBookings = formatBookingsData(result);

      setBookings(formattedBookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      if (!silent) {
        toast.error(
          error.response?.data?.message || "Failed to load bookings"
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useRealtimeRefresh("booking:changed", () =>
    fetchBookings({ silent: true })
  );

  const cancelBooking = async (bookingId) => {
    try {
      const response = await axiosInstance.post(
        `/api/user/booking/${bookingId}/cancel`
      );

      toast.success(response.data.message || "Cancellation initiated");

      await fetchBookings();

      return true;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Cancellation failed"
      );

      return false;
    }
  };

  return { bookings, loading, cancelBooking };
}
