import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    turf: { type: mongoose.Schema.Types.ObjectId, ref: "Turf", required: true },
    // Booking the review came from (links the review to a verified match pass).
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    // Optional per-facility scores collected in the player review modal.
    categories: {
      turfQuality: { type: Number, min: 1, max: 5 },
      floodlights: { type: Number, min: 1, max: 5 },
      cleanliness: { type: Number, min: 1, max: 5 },
      staffCheckIn: { type: Number, min: 1, max: 5 },
    },
    // Owner's public response, editable until the owner is happy with it.
    ownerReply: { type: String, default: null, trim: true },
    ownerReplyAt: { type: Date, default: null },
    // Flagged reviews need follow-up from the owner's team.
    flagged: { type: Boolean, default: false },
    flaggedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("Review", reviewSchema);
