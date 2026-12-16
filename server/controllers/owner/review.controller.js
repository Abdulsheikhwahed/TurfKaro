import mongoose from "mongoose";
import Turf from "../../models/turf.model.js";
import Review from "../../models/review.model.js";
import { emitReviewChanged } from "../../realtime/index.js";
import { extractReviewTags } from "../../utils/reviewInsights.js";

const CATEGORY_KEYS = ["turfQuality", "floodlights", "cleanliness", "staffCheckIn"];

const serializeReview = (review) => {
  const user = review.user || {};
  const turf = review.turf || {};
  const booking = review.booking || null;

  let categories = null;
  if (review.categories && typeof review.categories === "object") {
    const clean = {};
    for (const key of CATEGORY_KEYS) {
      const value = Number(review.categories[key]);
      clean[key] =
        Number.isFinite(value) && value >= 1 && value <= 5 ? value : null;
    }
    if (Object.values(clean).some((value) => value !== null)) {
      categories = clean;
    }
  }

  const repliedAt = review.ownerReplyAt || null;
  const replyDelayMs =
    review.ownerReply && repliedAt
      ? Math.max(
          0,
          new Date(repliedAt).getTime() - new Date(review.createdAt).getTime()
        )
      : null;

  const passCode = booking?.passCode || null;
  const ref =
    passCode ||
    `RV-${String(review._id || "").slice(-6).toUpperCase()}`;

  return {
    id: review._id,
    rating: review.rating,
    comment: review.comment,
    tags: extractReviewTags(review.comment),
    createdAt: review.createdAt,
    user: {
      id: user._id || null,
      name: user.name || "Deleted user",
      avatar: user.avatar || "",
    },
    turf: {
      id: turf._id || null,
      name: turf.name || "Unknown turf",
      image: turf.image || "",
      location: turf.location || "",
      sports: turf.sportTypes || [],
    },
    booking: booking
      ? {
          id: booking._id,
          passCode,
          status: booking.status || "confirmed",
        }
      : null,
    ref,
    sport: (turf.sportTypes && turf.sportTypes[0]) || "Multi-Sport",
    categories,
    ownerReply: review.ownerReply || null,
    ownerReplyAt: repliedAt,
    replyDelayMs,
    status: review.ownerReply ? "replied" : "needs-reply",
    flagged: Boolean(review.flagged),
    flaggedAt: review.flaggedAt || null,
  };
};

const reviewPopulate = (query) =>
  query
    .populate("user", "name avatar")
    .populate("turf", "name image location sportTypes owner")
    .populate("booking", "passCode status");

// Owner review dashboard payload: all owner turfs + every review enriched with
// player, turf, verified pass reference, tags, reply and flag state.
export const getOwnerReviews = async (req, res) => {
  const ownerId = req.owner.id;

  try {
    const turfs = await Turf.find({ owner: ownerId })
      .select("name image location sportTypes")
      .lean();

    const turfIds = turfs.map((turf) => turf._id);
    const reviews = await reviewPopulate(
      Review.find({ turf: { $in: turfIds } }).sort({ createdAt: -1 })
    ).lean();

    return res.status(200).json({
      turfs: turfs.map((turf) => ({
        id: turf._id,
        name: turf.name,
        image: turf.image,
        location: turf.location,
        sports: turf.sportTypes || [],
      })),
      reviews: reviews.map(serializeReview),
    });
  } catch (error) {
    console.error("Error in getOwnerReviews", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Small endpoint used by the sidebar badge to show how many reviews still need
// a reply without loading the full dashboard payload.
export const getPendingReviewCount = async (req, res) => {
  const ownerId = req.owner.id;

  try {
    const turfs = await Turf.find({ owner: ownerId }).select("_id").lean();
    const turfIds = turfs.map((turf) => turf._id);

    const pendingCount = await Review.countDocuments({
      turf: { $in: turfIds },
      ownerReply: null,
    });

    return res.status(200).json({ pendingCount });
  } catch (error) {
    console.error("Error in getPendingReviewCount", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Find a review and its turf, verifying that the turf belongs to this owner.
const loadOwnedReview = async (reviewId, ownerId) => {
  if (!mongoose.isValidObjectId(reviewId)) return { error: "not-found" };

  const review = await Review.findById(reviewId);
  if (!review) return { error: "not-found" };

  const turf = await Turf.findById(review.turf).select("owner");
  if (!turf) return { error: "not-found" };
  if (String(turf.owner) !== String(ownerId)) return { error: "forbidden" };

  return { review, turf };
};

export const replyToReview = async (req, res) => {
  const ownerId = req.owner.id;
  const replyText = typeof req.body?.reply === "string" ? req.body.reply.trim() : "";

  if (!replyText) {
    return res.status(400).json({ message: "Reply cannot be empty" });
  }
  if (replyText.length > 1000) {
    return res
      .status(400)
      .json({ message: "Reply must be 1000 characters or fewer" });
  }

  try {
    const { review, turf, error } = await loadOwnedReview(req.params.id, ownerId);
    if (error === "not-found") {
      return res.status(404).json({ message: "Review not found" });
    }
    if (error === "forbidden") {
      return res
        .status(403)
        .json({ message: "You can only reply to reviews on your turfs" });
    }

    review.ownerReply = replyText;
    review.ownerReplyAt = new Date();
    await review.save();

    const populated = await reviewPopulate(Review.findById(review._id)).lean();
    emitReviewChanged({
      ownerId,
      turfId: turf._id,
      reviewId: review._id,
      action: "replied",
    });

    return res.status(200).json({
      message: "Reply published",
      review: serializeReview(populated),
    });
  } catch (err) {
    console.error("Error in replyToReview", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const flagReview = async (req, res) => {
  const ownerId = req.owner.id;

  try {
    const { review, turf, error } = await loadOwnedReview(req.params.id, ownerId);
    if (error === "not-found") {
      return res.status(404).json({ message: "Review not found" });
    }
    if (error === "forbidden") {
      return res
        .status(403)
        .json({ message: "You can only flag reviews on your turfs" });
    }

    const flagged =
      typeof req.body?.flagged === "boolean"
        ? req.body.flagged
        : !review.flagged;

    review.flagged = flagged;
    review.flaggedAt = flagged ? new Date() : null;
    await review.save();

    const populated = await reviewPopulate(Review.findById(review._id)).lean();
    emitReviewChanged({
      ownerId,
      turfId: turf._id,
      reviewId: review._id,
      action: flagged ? "flagged" : "unflagged",
    });

    return res.status(200).json({
      message: flagged ? "Review flagged for follow-up" : "Flag resolved",
      review: serializeReview(populated),
    });
  } catch (err) {
    console.error("Error in flagReview", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
