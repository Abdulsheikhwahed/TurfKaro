import { useParams } from "react-router-dom";
import useDateSelection from "./useDateSelection";
import useTimeSelection from "./useTimeSelection";
import useDurationSelection from "./useDurationSelection";
import useBookingConfirmation from "./useBookingConfirmation";
import { useMemo, useState } from "react";
import { quoteFromDayPrices } from "../utils/pricing";

const useReservation = (addKit = false) => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = useState(null);
  const [bookedTime, setBookedTime] = useState([]);
  const [timeSlots, setTimeSlots] = useState({ openTime: "", closeTime: "" });
  const [pricePerHour, setPricePerHour] = useState(0);
  const [dayPrices, setDayPrices] = useState([]);
  const [dayType, setDayType] = useState("weekday");
  const [duration, setDuration] = useState(1);

  const { handleDateChange } = useDateSelection(
    setSelectedDate,
    setSelectedStartTime,
    setDuration
  );

  const { availableTimes, handleTimeSelection, isTimeSlotBooked } =
    useTimeSelection(
      selectedDate,
      id,
      setSelectedStartTime,
      setBookedTime,
      setTimeSlots,
      setPricePerHour,
      bookedTime,
      timeSlots,
      setDuration,
      setDayPrices,
      setDayType
    );

  const { handleDurationChange, isDurationAvailable } = useDurationSelection(
    selectedStartTime,
    timeSlots,
    isTimeSlotBooked,
    setDuration
  );

  // Itemized quote matching the server pricing rules for the selected date.
  const quote = useMemo(
    () =>
      quoteFromDayPrices({
        dayPrices,
        startTime: selectedStartTime,
        duration,
        basePrice: pricePerHour || 0,
        addKit,
      }),
    [dayPrices, selectedStartTime, duration, pricePerHour, addKit]
  );

  const payableTotal = quote.total;

  const { confirmReservation, confirmOfflineReservation } =
    useBookingConfirmation(
      id,
      selectedDate,
      selectedStartTime,
      duration,
      pricePerHour,
      setLoading,
      payableTotal,
      addKit
    );

  return {
    selectedDate,
    selectedStartTime,
    duration,
    availableTimes,
    timeSlots,
    dayPrices,
    dayType,
    quote,
    payableTotal,
    handleDateChange,
    handleTimeSelection,
    handleDurationChange,
    isTimeSlotBooked,
    isDurationAvailable,
    confirmReservation,
    confirmOfflineReservation,
    pricePerHour,
    loading,
  };
};

export default useReservation;
