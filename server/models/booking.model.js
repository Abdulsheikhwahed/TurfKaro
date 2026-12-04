import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    turf: { type: mongoose.Schema.Types.ObjectId, ref: "Turf" },
    timeSlot: { type: mongoose.Schema.Types.ObjectId, ref: "TimeSlot" },
    totalPrice: { type: Number, required: true },
    qrCode: { type: String, required: true },
    status: { type: String, enum: ["confirmed", "cancelled", "refunded"], default: "confirmed" },
    cancelledAt: Date, refundId: String,
    // "online" = paid via Razorpay, "offline" = booked online but paid at the turf.
    paymentMethod: { type: String, enum: ["online", "offline"], default: "online" },
    // "paid" for successful online payment; "pending" until collected at the venue.
    paymentStatus: { type: String, enum: ["paid", "pending"], default: "paid" },
    payment: {
      orderId: { type: String },
      paymentId: { type: String },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);
