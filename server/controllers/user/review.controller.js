import mongoose from "mongoose";
import Review from "../../models/review.model.js";
import Turf from "../../models/turf.model.js";
import Booking from "../../models/booking.model.js";
import { emitReviewChanged } from "../../realtime/index.js";

const CATEGORY_KEYS = ["turfQuality", "floodlights", "cleanliness", "staffCheckIn"];

const parseCategories = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const clean = {};
  for (const key of CATEGORY_KEYS) {
    const value = Number(raw[key]);
    if (Number.isFinite(value) && value >= 1 && value <= 5) {
      clean[key] = Math.round(value);
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
};

export const addReview = async (req, res) => {
  const userId = req.user.user;
  const { id } = req.params;
  const { rating, review: comment, bookingId, categories } = req.body;

  const numericRating = Number(rating);
  const text = typeof comment === "string" ? comment.trim() : "";

  if (!text) {
    return res
      .status(400)
      .json({ message: "Please provide all the required fields" });
  }
  if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
    return res
      .status(400)
      .json({ message: "Rating must be between 1 and 5 stars" });
  }

  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Turf not found" });
    }
    const turf = await Turf.findById(id);
    if (!turf) {
      return res.status(404).json({ message: "Turf not found" });
    }

    // Reviews submitted from a completed booking link back to that booking so
    // the owner sees the verified match pass reference.
    let booking = null;
    if (bookingId) {
      if (!mongoose.isValidObjectId(bookingId)) {
        return res.status(400).json({ message: "Invalid booking reference" });
      }
      booking = await Booking.findOne({ _id: bookingId, user: userId }).select(
        "turf"
      );
      if (!booking || String(booking.turf) !== String(turf._id)) {
        return res
          .status(400)
          .json({ message: "This booking does not belong to this turf" });
      }
    }

    const cleanCategories = parseCategories(categories);
    const review = new Review({
      user: userId,
      turf: id,
      booking: booking ? booking._id : null,
      rating: Math.round(numericRating),
      comment: text,
      ...(cleanCategories ? { categories: cleanCategories } : {}),
    });

    turf.reviews.push(review._id);

    await Promise.all([turf.save(), review.save()]);
    emitReviewChanged({
      ownerId: turf.owner,
      turfId: id,
      reviewId: review._id,
      action: "created",
    });
    return res
      .status(201)
      .json({ message: "Review added successfully", reviewId: review._id });
  } catch (error) {
    console.error("Error in addReview", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const viewReviewsByTurf = async (req, res) => {
  const { id } = req.params; // turf id
  try {
    const reviews = await Review.find({ turf: id })
      .sort({ createdAt: -1 })
      .populate("user", "name avatar");
    const averageRating =
      reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length; // average rating
    return res.status(200).json({
      message: "Reviews retrieved successfully",
      reviews,
      averageRating,
    });
  } catch (error) {
    console.error("Error in viewReviewsByTurf", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
