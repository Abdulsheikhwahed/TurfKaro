import { useEffect, useState, useCallback } from "react";
import axiosInstance from "./useAxiosInstance";
import toast from "react-hot-toast";
import { format, parseISO, isValid, isSameDay } from "date-fns";
import useRealtimeRefresh from "../realtime/useRealtimeRefresh";

export default function useBookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const formatBookingsData = (rawBookings) => {
    if (!Array.isArray(rawBookings)) return [];

    const now = new Date();

    return rawBookings
      .map((booking) => {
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
              dayLabel: "Date unavailable",
              slotLabel: "Time unavailable",
              startMs: null,
              endMs: null,
            },
          };
        }

        // The server stores slots as selected wall-clock time + 5h30m, clamped
        // to the selected IST calendar date. Undo the shift, and when that
        // crosses midnight (evening slots), wrap forward so the slot stays on
        // its intended date instead of jumping to the previous day.
        const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
        const DAY_MS = 24 * 60 * 60 * 1000;
        const adjustTime = (timeString) => {
          const date = parseISO(timeString);
          if (!isValid(date)) return null;
          const istMinutesOfDay =
            Math.floor((date.getTime() + IST_OFFSET_MS) / 60000) % 1440;
          const adjustment =
            istMinutesOfDay < 330 ? DAY_MS - IST_OFFSET_MS : -IST_OFFSET_MS;
          return new Date(date.getTime() + adjustment);
        };

        const adjustedStartTime = adjustTime(timeSlot.startTime);
        const adjustedEndTime = adjustTime(timeSlot.endTime);

        let dayLabel = "N/A";
        if (adjustedStartTime) {
          if (isSameDay(adjustedStartTime, now)) {
            dayLabel = `Today, ${format(adjustedStartTime, "d MMM")}`;
          } else if (adjustedStartTime.getFullYear() === now.getFullYear()) {
            dayLabel = format(adjustedStartTime, "EEE, d MMM");
          } else {
            dayLabel = format(adjustedStartTime, "d MMM yyyy");
          }
        }

        const formattedStartTime = adjustedStartTime
          ? format(adjustedStartTime, "hh:mm a")
          : "N/A";
        const formattedEndTime = adjustedEndTime
          ? format(adjustedEndTime, "hh:mm a")
          : "N/A";

        return {
          ...booking,
          timeSlot: {
            ...timeSlot,
            formattedStartTime,
            formattedEndTime,
            date: adjustedStartTime
              ? format(adjustedStartTime, "dd MMM yyyy")
              : "N/A",
            dayLabel,
            slotLabel: `${formattedStartTime} – ${formattedEndTime}`,
            startMs: adjustedStartTime ? adjustedStartTime.getTime() : null,
            endMs: adjustedEndTime ? adjustedEndTime.getTime() : null,
          },
        };
      })
      .filter(Boolean);
  };

  const fetchBookings = useCallback(async (options = {}) => {
    const silent = options?.silent === true;
    if (!silent) setLoading(true);

    try {
      const response = await axiosInstance.get(
        "/api/user/booking/get-bookings"
      );

      const formattedBookings = formatBookingsData(response.data);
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

      await fetchBookings({ silent: true });

      return true;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Cancellation failed"
      );

      return false;
    }
  };

  return {
    bookings,
    loading,
    cancelBooking,
    refreshBookings: () => fetchBookings({ silent: true }),
  };
}
