import { useState } from "react";
import axiosInstance from "./useAxiosInstance";
import toast from "react-hot-toast";

const EMPTY_CATEGORIES = {
  turfQuality: 0,
  floodlights: 0,
  cleanliness: 0,
  staffCheckIn: 0,
};

const useWriteReview = () => {
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [turfId, setTurfId] = useState(null);
  const [bookingId, setBookingId] = useState(null);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [categories, setCategories] = useState(EMPTY_CATEGORIES);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openReviewModal = (id, booking = null) => {
    setTurfId(id);
    setBookingId(booking?._id || booking || null);
    setIsReviewModalOpen(true);
  };

  const closeReviewModal = () => {
    setIsReviewModalOpen(false);
    setTurfId(null);
    setBookingId(null);
    setRating(0);
    setReview("");
    setCategories(EMPTY_CATEGORIES);
  };

  const handleRatingChange = (newRating) => {
    setRating(newRating);
  };

  const handleReviewChange = (event) => {
    setReview(event.target.value);
  };

  const handleCategoryChange = (key, value) => {
    setCategories((prev) => ({
      ...prev,
      [key]: prev[key] === value ? 0 : value,
    }));
  };

  const submitReview = async () => {
    if (!turfId) return;

    setIsSubmitting(true);

    try {
      const ratedCategories = Object.fromEntries(
        Object.entries(categories).filter(([, value]) => value >= 1)
      );
      const payload = {
        rating,
        review,
        ...(bookingId ? { bookingId } : {}),
        ...(Object.keys(ratedCategories).length > 0
          ? { categories: ratedCategories }
          : {}),
      };
      const response = await axiosInstance.post(
        `/api/user/review/${turfId}`,
        payload
      );
      toast.success(response.data?.message || "Review submitted successfully");
      closeReviewModal();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Could not submit your review"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isReviewModalOpen,
    rating,
    review,
    categories,
    isSubmitting,
    openReviewModal,
    closeReviewModal,
    handleRatingChange,
    handleReviewChange,
    handleCategoryChange,
    submitReview,
  };
};

export default useWriteReview;
