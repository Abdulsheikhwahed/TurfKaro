import { format, parse, set, formatISO, addHours, parseISO } from "date-fns";
import toast from "react-hot-toast";
import axiosInstance from "./useAxiosInstance";
import { createOrder, handlePayment } from "../config/razorpay";
import "https://checkout.razorpay.com/v1/checkout.js";
import { useNavigate } from "react-router-dom";

const useBookingConfirmation = (
  id,
  selectedDate,
  selectedStartTime,
  duration,
  pricePerHour,
  setLoading,
  payableTotal,
  addKit = false
) => {
  const navigate = useNavigate();

  // Build the ISO date range + the shared booking payload once.
  const buildBookingData = () => {
    const selectedTurfDate = format(selectedDate, "yyyy-MM-dd");
    const parsedStartTime = parse(selectedStartTime, "hh:mm a", new Date());

    const combinedStartDateTime = set(parseISO(selectedTurfDate), {
      hours: parsedStartTime.getHours(),
      minutes: parsedStartTime.getMinutes(),
      seconds: 0,
      milliseconds: 0,
    });

    const combinedEndDateTime = addHours(combinedStartDateTime, duration);

    return {
      selectedTurfDate,
      startTimeISO: formatISO(combinedStartDateTime),
      endTimeISO: formatISO(combinedEndDateTime),
      paymentAmount: payableTotal ?? pricePerHour * duration,
    };
  };

  // Online payment: create a Razorpay order, collect payment, then verify.
  const confirmReservation = async () => {
    const { selectedTurfDate, startTimeISO, endTimeISO, paymentAmount } =
      buildBookingData();

    try {
      setLoading(true);

      const order = await createOrder({
        turfId: id,
        startTime: startTimeISO,
        selectedTurfDate,
        duration,
        addKit: Boolean(addKit),
        totalPrice: paymentAmount,
      });
      setLoading(false);

      const razorpayResponse = await handlePayment(order.order, order.user);
      setLoading(true);
      const bookingData = {
        id,
        duration,
        startTime: startTimeISO,
        endTime: endTimeISO,
        totalPrice: paymentAmount,
        addKit: Boolean(addKit),
        selectedTurfDate,
        paymentId: razorpayResponse.razorpay_payment_id,
        orderId: razorpayResponse.razorpay_order_id,
        razorpay_signature: razorpayResponse.razorpay_signature,
      };

      const response = await axiosInstance.post(
        "/api/user/booking/verify-payment",
        bookingData
      );
      const result = await response.data;
      toast.success(result.message || "Payment verified and booking confirmed.");
      navigate("/auth/booking-history", { replace: true });
    } catch (err) {
      if (err.response) toast.error(err.response?.data?.message || "Payment verification failed.");
      else if (err.message) toast.error(err.message);
      else toast.error("Payment was not completed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Offline payment: reserve the slot now, pay the turf directly when you play.
  const confirmOfflineReservation = async () => {
    const { selectedTurfDate, startTimeISO, endTimeISO, paymentAmount } =
      buildBookingData();

    try {
      setLoading(true);
      const response = await axiosInstance.post(
        "/api/user/booking/book-offline",
        {
          id,
          duration,
          startTime: startTimeISO,
          endTime: endTimeISO,
          totalPrice: paymentAmount,
          addKit: Boolean(addKit),
          selectedTurfDate,
        }
      );
      toast.success(
        response.data?.message || "Booking confirmed. Please pay at the turf."
      );
      navigate("/auth/booking-history", { replace: true });
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Could not create the booking. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    confirmReservation,
    confirmOfflineReservation,
  };
};

export default useBookingConfirmation;
